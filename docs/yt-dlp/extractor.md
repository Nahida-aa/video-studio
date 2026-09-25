# Extract 层: 站点适配器系统

`yt_dlp/extractor/` — 941 个站点提取器。核心思想:**每站点一个文件一个子类,
不写中心路由表**。

## 1. 一个 extractor 的最小骨架

以 `acast.py` 为例 (最小实现):

- 类常量 `_VALID_URL`: 一条多行正则 (`(?x)`), 用命名组 `(?P<id>...)` 抓 ID。
  支持单字符串或正则列表 (`variadic`, 见 `common.py:616-624`)。
- 必须实现 `_real_extract(self, url)`: 抓页面/调 API → 返回 `info_dict`。
- 可选: `_NETRC_MACHINE` + `_perform_login` (登录)、`_TESTS` (回归样本)、
  `IE_DESC`、`_EMBED_REGEX` (被别站嵌入时的识别)。

```python
class ACastIE(InfoExtractor):
    _VALID_URL = r'(?x)https?://www\.acast\.com/(?P<path>[\w.-]+)'
    def _real_extract(self, url):
        ...
        return {'id': ..., 'title': ..., 'formats': [...]}
```

类名必须以 `IE` 结尾——这是注册时唯一的"签名约定"。

## 2. 注册与匹配: "import + 名字扫描", 没有元类

本版本**没有** InfoExtractorMetaClass。注册机制 (`extractor/extractors.py:17-31`):

1. `from . import _extractors` — 一个 2400 行的纯 import 清单 (`_extractors.py`)。
2. `dir(_extractors)` 里所有 `name.endswith('IE')` 的成员构建 `_CLASS_LOOKUP`。
3. 刻意排序: `.youtube` 模块最前 (匹配性能) → 其余 → `GenericIE` 兜底最后。
4. 写入全局注册表 `_extractors_context.value` (`extractor/__init__.py:17-22`)。

**URL 匹配没有映射表**: `YoutubeDL.extract_info` 遍历所有 extractor,
取第一个 `ie.suitable(url)` 命中的。`suitable()` (`common.py:627`) → `_match_valid_url`
把 `_VALID_URL` 编译成正则逐个 match, 返回第一个命中对象; `_match_id` 取命名组 `id`
(`common.py:633-635`)。

> 注意: `__init_subclass__` (`common.py:4122-4137`) 只服务**插件覆写**, 与内置注册无关。

### 性能: lazy_extractors

941 个模块全部 import 很慢。`extractors.py:8-15`: 默认 `from .lazy_extractors import
_CLASS_LOOKUP` — 启动时只加载**占位类** (惰性代理), 真类首次使用时才 import 对应模块。

## 2.5 引擎内部其实长这样: extractor 家族 (ast-grep 结构统计)

用 ast-grep (0.45) 实测整个 yt_dlp/extractor 目录:

| 结构 | 数量 |
|---|---|
| 直接继承 `InfoExtractor` 的类 | 1176 |
| 继承**其它 extractor** (内部基类/家族复用) 的类 | 839 |
| `_VALID_URL = ...` 定义 (可能一个类多条正则) | 1732 |

839 / (1176+839) ≈ 42% 的 extractor 不是平铺的, 而是**家族式继承**。
以 `bilibili.py` 为例 (`ast-grep outline` 输出), 一个站 = 一棵 4 层继承树、13 个类:

```text
BilibiliBaseIE(InfoExtractor)          ← 站点级基类: 签名(_sign_wbi)、字幕、评论、
│                                       章节等一堆共享方法都在这
├── BiliBiliIE / BiliBiliBangumiIE / ...    ← 每个 URL 形态一个子类,
│                                        只覆写 _real_extract + _VALID_URL
├── BilibiliCheeseBaseIE(BilibiliBaseIE)    ← 细分领域(课程)再抽象一层
│   ├── BilibiliCheeseIE
│   └── BilibiliCheeseSeasonIE
└── BilibiliSpaceBaseIE(BilibiliBaseIE)
    └── BilibiliSpaceListBaseIE
        ├── BilibiliCollectionListIE   ← 覆写 suitable(), 拦截特定 URL 形态
        └── BilibiliSeriesListIE
```

要点: **一个站点不是一个 extractor, 而是一组共享基类 + N 个 URL 形态子类**。
公共逻辑 (登录/签名/cookie/子方法) 集中在 `*BaseIE`, 子类只声明自己的正则和
`_real_extract`; 有特殊页面形态冲突时再覆写 `suitable()` 抢 URL。(这也是
`outline` 这类结构查询工具的价值: 不用 grep 正则, 直接看继承关系与成员。)

## 3. 信息字典 info_dict 协议

`common.py:120-529` 是 extractor 与核心层的**唯一契约**:

- 必填: `id`、`title`; 且 `formats` / `url` 二选一。
- `_type` 缺省 = 单视频; `'playlist'`/`'multi_video'` 需 `entries` (`playlist_result`,
  惰性生成器); `'url'`/`'url_transparent'` 把后续处理**转发给另一个 IE**
  (`url_result`) —— 即引擎可以嵌套组合。
- `formats` 条目字段 (`:129-278`): `url` 必填, 其余 `format_id/ext/acodec/vcodec/
  width/height/tbr/filesize/protocol/http_headers/fragments/...` 全是**可选项**,
  缺的由核心层补算 (如 resolution、ext)。

关键点:**引擎只承诺最小字段集, 核心层负责补全、过滤、排序** (见 core-plugins.md)。

## 4. generic 回退: 没有专属 extractor 时的通用手段

`generic.py` 是 `.*` 兜底, 别的站不解析时接管。抓取手段清单:

1. **直链探测**: Content-Type 是 `audio|video|mpegurl` 就直接下 (`:859-886`);
   再读前 512 字节非 HTML 当直链 (`:892-914`); `#EXTM3U` 识别 HLS (`:894-899`)。
2. **清单分派**: 按根标签 rss / SmoothStreamingMedia / smil / xspf / mpd / f4m。
3. **遍历所有 IE 的 embed 识别**: 逐个调 `<IE>.extract_from_webpage()`,
   靠每个 IE 的 `_EMBED_REGEX` 认别站嵌入 (优图比/iframe), 支持 `StopExtraction` 独占。
4. **meta/og 抓取**: `twitter:player:stream`、`og:video/audio`、meta refresh 跳转。
5. **裸正则** 找 `file=`/`source=`/`video_url`, 再按扩展名分派 m3u8/mpd/f4m。

> 对我们的启发: 宝宝巴士那类"页面直接内嵌直链"的场景, 在 yt-dlp 里其实由 generic
> 或 `_EMBED_REGEX` 覆盖; 而真正需要的是"页面有私有 API/签名逻辑"时才值得写专属 extractor。

## 5. 缓存 / 登录 / cookie

- **文件式 KV 缓存** (`cache.py:13-91`): 存 `$XDG_CACHE_HOME/yt-dlp/{section}/{key}.json`,
  `store` 带版本戳, `load(section, key, min_ver=...)` 兼容旧格式。典型用法:
  soundcloud 缓存 client_id、brightcove 缓存 policy_key。
- **登录四阶段生命周期** (`common.py:653-671`): `_initialize_pre_login` →
  若 `supports_login()` (有 `_NETRC_MACHINE`) 且覆写了 `_perform_login` → 取凭据
  (CLI 参数优先, 其次 netrc) → `_perform_login` → `_real_initialize` → `_ready=True`。
- **cookie**: `_set_cookie` / `_get_cookies(url)` 读写 cookiejar; extractor 借此
  判断登录态 (如 bilibili 看 SESSDATA)。

## 要点小结

1. 声明式注册 (`_VALID_URL`) + 顺序贪心匹配 + 通配兜底, 新增站点零路由改动。
2. `_type='url'/'url_transparent'` 让引擎可组合复用 (嵌套)。
3. 最小字段契约 + 核心层补全, 引擎与展示/下载解耦。
4. 显式四阶段生命周期便于登录/初始化复用与测试。
5. 文件式 KV 缓存 + 版本戳, 避免每次重新取密钥/登录。