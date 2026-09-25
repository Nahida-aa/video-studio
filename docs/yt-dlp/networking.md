# Networking 层: 可插拔 HTTP 后端

`yt_dlp/networking/` — 全链路（extractor / downloader / pp）统一的请求抽象。
任何代码都不直接 `requests.get()`, 而是 `YoutubeDL.urlopen()` → `RequestDirector.send()`。

## 1. 核心类型与职责划分

| 文件 | 职责 |
|---|---|
| `common.py` | `RequestDirector`(:51)、抽象基类 `RequestHandler`(:149)、`Request`(:385)、`Response`(:512)、`Features` 能力枚举(:144)、`register_preference`(:37)、`register_rh`(:136) |
| `exceptions.py` | 统一异常体系: `RequestError` → `UnsupportedRequest` / `NoSupportingHandlers` / `TransportError` → `HTTPError` / `IncompleteRead` / `SSLError` / `ProxyError` |
| `_helper.py` | SSL 上下文、socks、会话复用 (`InstanceStoreMixin`)、`wrap_request_errors` 包装器 |
| `_urllib.py` / `_requests.py` / `_curlcffi.py` | 三个后端, 各自自适应到 `RequestHandler` 接口, 用 `@register_rh` 自注册 |
| `impersonate.py` | 浏览器指纹模拟: `ImpersonateTarget` 数据类、`ImpersonateRequestHandler` 混入、目标匹配/降级 |
| `__init__.py` | 按依赖可用性条件导入各后端, 缺依赖仅告警 |

## 2. RequestDirector 处理一个请求

1. `send` (`common.py:94`): 无 handler 报错。
2. `_get_handlers` (:80): 对注册的每个 handler 累加所有 **preference 分数**
   （如 requests=100、curl_cffi=-100、需要指纹模拟 +1000），按分排序。
3. 依序 `handler.validate(request)` (:108): 校验 URL scheme / proxy scheme /
   `Features` 能力 / `Request.extensions`; 抛 `UnsupportedRequest` 就换下一个 handler。
4. 命中后 `handler.send(request)` (:117): `RequestError` 上抛;
   未知异常记为 unexpected 并尝试下一个.
5. 全不匹配 → `NoSupportingHandlers`（聚合各 handler 失败原因）, 由 urlopen 层翻译成用户可读错误。

关键点:**后端选择不是"第一个能用", 而是"能力评分排队 + validate 兜底"**。

## 3. 装饰逻辑的三个注入点（本版本无洋葱中间件）

- **Preference**: `register_preference(func(handler, request)->int)` 可在运行时按
  (handler 类, 请求) 打分, 决定"这请求该走哪个后端"（如必须 curl_cffi 指纹）。
- **Request.extensions**: 请求级覆盖 `cookiejar/timeout/legacy_ssl/impersonate`;
  后端 pop 掉自己支持的扩展, 剩未知扩展即拒绝 — 爬虫 A 要 cookie A、
  爬虫 B 要指纹 B 时无需动全局。
- **全局默认由工厂注入**: UA (`std_headers`)、全局 cookiejar、代理,
  在 `build_request_director` 统一装配。

## 4. 后端适配接口

```python
class RequestHandler(abc.ABC):                 # common.py:149
    _SUPPORTED_URL_SCHEMES                     # 能力声明 (:219)
    _SUPPORTED_PROXY_SCHEMES
    _SUPPORTED_FEATURES                        # Features 枚举 (:144)
    def validate(self, request)                # (:350)
    def send(self, request) -> Response        # (:356)
    @abc.abstractmethod
    def _send(self, request) -> Response       # (:362) ← 后端唯一必须实现
```

各后端只写 `_send` + 少量钩子，其余（头合并、cookie/jar、超时/代理解析、错误包装）
全在基类。**错误映射是统一异常体系的关键**: `_requests.py:339-356` 把 requests 的
`SSLError/ProxyError/其它` 逐一翻译成统一异常; 非 2xx → `HTTPError`。

## 5. TLS 指纹模拟 (curl_cffi 后端)

网站风控主要看 TLS hello 指纹 + HTTP/2 指纹。`CurlCFFIRH` 维护
`BROWSER_TARGETS` (按 curl_cffi 版本映射 chrome/safari/firefox/edge/tor),
按"需求分辨率"优先选非移动端/新版本, 不可靠目标降权; `_send` 把 `impersonate=`
传给 curl 底层, 并在 `Response.extensions` 记录实际用到的目标（便于降级回看）。
请求时还会移除与默认 `std_headers` 相同的头以避免污染指纹。

## 6. 可复用到我们的点

我们 (`packages/download/src/engine/babybus.rs`) 现在每引擎自己
`ureq::get().header(UA).call()`, 异常是 anyhow、无能力协商/统一重试/请求级覆盖。

值得引入（按价值排序）:

1. **统一异常 + 翻译层**: `HttpError(status)` / `TransportError` / `SslError` /
   `ProxyError`, 各引擎只做"底层异常 → 统一异常"簿记, 重试逻辑可对所有
   transport / 5xx 通用。
2. **能力 + 评分分流**: 引擎声明 `handles(source)` 之外再声明
   能力 (直链/extractor/api/需指纹), 路由按能力排队 + validate 兜底,
   而不是 `match source { ... }`。这样新增引擎不动路由表。
3. **请求级覆盖**: 全局默认 (UA/超时/代理) 由工厂注入, 单请求 extensions 覆盖 —
   `http_headers` / `cookiejar` / `impersonate` per-request 传递。
4. **连接会话实例池**: 按 `(proxy, jar, ssl)` 键缓存连接, 天然支持"每 cookie 池
   一个会话"。
5. **目标画像降级**: 指纹/UA 弄成可匹配数据类 (`ImpTarget{client, version, os, ...}`),
   失败自动降级并记录实际目标 — 我们做多站点风控时再按需引入。