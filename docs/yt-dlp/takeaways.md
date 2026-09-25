# 借鉴清单: 对应 video-studio 的 engine 演进

> 基于前面几篇的 yt-dlp 研究, 按"现在就能做 / 引入多个引擎时做 / 远程期再做"
> 三级给出建议, 每条映射到现有代码。

## 现在就能做 (低成本)

### 1. 引擎 vs 请求管线分层
- 现状: `engine/babybus.rs` 里直接 `ureq::get().header(UA).call()`
  (fetch_page / download_with_progress 各一次), yt-dlp 引擎走子进程。
- 建议: 抽一个 `http_client` 小模块 (统一 UA/超时/代理), 引擎只拿到
  `&HttpClient`; 网络细节 (重试/错误归一) 集中一处, 而不是每引擎一份。
- 对应 yt-dlp: networking 层, `RequestDirector` + handler 兜底。

### 2. 统一网络错误类型
- 现状: 各处 `anyhow!("GET ... 失败: {e}")` — 调用方无法区分"连不上/4xx/5xx/
  超时", 无法决定是否重试。
- 建议: 引入 `HttpError::status/reason`, 把 transport/ssl/proxy/status 单独成类,
  每个引擎的 `?` 只做"底层→统一"翻译。这是后续通用重试的**前提**。

### 3. 补全字段集中到驱动层 (已有雏形)
- 现状: `engine::meta_id` / `group_from_meta` + `BaseInfo::from_meta` 已经让
  引擎只吐原始值, 目录/落盘在 lib.rs。
- 建议: 沿这个方向把"缺省补全"做成 `setdefault` 语义 (只添缺失键, 不覆盖引擎
  值), 比如 babybus 缺 `description`/`categories` 时驱动层补空, 而不要求引擎吐齐。

### 4. 进度回调升级为 hooks 列表
- 现状: `on_progress: Option<Arc<dyn Fn(f32)>>`(单选),indicatif 与回调二选一。
- 建议: 保留 yt-dlp 的共享 status 思路: `Vec<Box<dyn Fn(&Progress)>>`,下载器
  内部同时驱动终端条与所有外部 hook; 为 GUI 留接口。

## 引入多个引擎时做

### 5. 声明式匹配替代硬路由
- 现状: `EngineRouter` 按 `VideoSource` 枚举 `match`/`handles()` 分发;
  新增站点要动枚举 + 路由 + source 分类三处。
- 建议: 学 `_VALID_URL` —— `Engine` 自带 `fn matches(&self, url) -> bool`
  (几条 URL host/pattern 声明), 路由器取"第一个匹配" + 一个 generic 兜底
  引擎抄底。引擎多了以后路由表自动消失。

### 6. 引擎协议里加"信息字典类型"
- 现状: `fetch_meta` 返回 `serde_json::Value`, 靠字段名约定。
- 建议: 定一个最小 `MetaFields` 结构 (`id/title/url/formats/...`), 引擎只填
  它认识的; 驱动层对缺失字段补算 (ext/resolution/时长的字符串形态)。
  这其实是你已经指出的"信息字典协议", yt-dlp 用 20 年验证了它的价值。

### 7. 每站点页面解析策略分层: 专属 extractor vs generic
- yt-dlp 的分布: 95% 站点只靠 `_EMBED_REGEX`/generic/og meta 就能下。
- 建议: 给引擎分两类——"专属引擎" (有私有 API/签名, 如 babybus SSR) 与
  "通用回退" (直链探测 + og 标签 + 嵌入识别)。新站点先试通用回退,
  不行再写专属, 而不是每站一个完整引擎。

## 远程期再做

### 8. 可插拔后端 + 能力协商 (对标 networking)
- 当出现"要 cookie A / 要指纹 B"时才值得: 后端声明能力 (scheme/特征),
  路由按能力评分 + validate 兜底, 请求级 extensions 覆盖。
- 我们现在用 ureq 单一后端, 先不做。

### 9. 后处理链 (对标 PostProcessor)
- 把 `packages/tools` 的 concat/audio 提取/烧壳等拉进来做成
  `run(info) -> (delete_list, new_info)` 链, 时机分桶
  (下载前/下载后/合并后)。在自研下载器稳定后利用率才高。

### 10. 本地插件加载
- 只有当"站点适配器"要独立分发/版本管理时才值得。参考:
  entry-point/插件目录 + merge 前插覆盖 + `YTDLP_NO_PLUGINS` 式开关。
  在编译期 Rust 里对应动态库或解释器运行时, 投入较大, 慎重。

## 一句话总结

yt-dlp 为什么能应付 2000+ 站点还活着: **把不变量 (信息字典协议、下载器协议、
PP 契约) 定得极小, 把可变量 (站点逻辑、网络后端、后处理) 全部插拔化**。
我们目前的 engine 抽象方向对, 下一步重点是: 统一 HTTP 客户端 + 统一网络异常 +
declarative 匹配 (声明式 URL 匹配替换枚举硬路由)。