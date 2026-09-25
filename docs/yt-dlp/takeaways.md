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

> 先分清两个层级, 别重复我犯过的错:
> - **引擎级路由**: `EngineRouter` 在"哪几个引擎"之间选 → 我们自己设计, yt-dlp 没有这层。
> - **引擎内 extractor 路由**: yt-dlp 用 `_VALID_URL` 声明式匹配自己的 941 个
>   extractor → 这是 yt-dlp **内部**机制, 只在我们的自研引擎变成"多站点"时才需要照搬。

### 5. 引擎级路由: 显式归属 + 兜底引擎 (独立设计, 不是 _VALID_URL 那套)

- 现状: `EngineRouter` 按 `VideoSource` 枚举硬分发; 新增站点动三处。
- 为什么不能照搬 yt-dlp: `_VALID_URL` 正则竞争是为了让一个引擎内含 941 个
  extractor 时"谁先匹配谁上", 靠顺序贪心 + Generic 兜底。跨**引擎**选择如果也
  用正则竞争, 会出现"babybus 域名被 yt-dlp 也 partial 匹配、谁下"的不确定; 而且
  我们的自研引擎与 yt-dlp 是**互补**关系 (怕 yt-dlp 爬不了才自研), 不是竞争关系。
- 建议:
  1. 每个引擎声明**域名/URL 归属** (显式 host 集, 如 `babybus.com`), 归属确定。
  2. 归属重叠时按引擎**优先级** (自研引擎 > yt-dlp), 避免贪心歧义。
  3. 无归属 → **兜底引擎** (yt-dlp) 接走 — 对应 yt-dlp GenericIE 思想, 但只在引擎层。
  4. 将来引擎内多站点时, 再把交接外包给自己引擎内部的 extractor 机制 (见 #5b)。
- 这样引擎表里加一行声明即可, 不动主流程; 路由决策集中、可测。

### 5b. 自研引擎变"多站点"时: 才引入 extractor 机制 (对标 yt-dlp)

- 若未来自研引擎要覆盖多个站 (比如又一个 SSR 直链站), 在**引擎内部**照搬
  yt-dlp 的组织 (extractor.md §2.5):
  - `fn matches(&self, url) -> bool` 声明式判断 (几个 host/路径 pattern)。
  - 一个站点一个 `*BaseIE` 类集中公共逻辑 (登录/cookie/签名), 子类只声明
    `matches` + `extract` — 对应 bilibili.py 的 4 层继承树 (13 类)。
  - 引擎内也有自己的 generic 回退 (直链探测 + og 标签), 而不是每站一个完整引擎。
- 现在只有 babybus 一个站, 先不建这层; 第 2 个自研站点出现时再抽。

### 6. 引擎协议里加"信息字典类型"
- 现状: `fetch_meta` 返回 `serde_json::Value`, 靠字段名约定。
- 建议: 定一个最小 `MetaFields` 结构 (`id/title/url/formats/...`), 引擎只填
  它认识的; 驱动层对缺失字段补算 (ext/resolution/时长的字符串形态)。
  这其实是你已经指出的"信息字典协议", yt-dlp 用 20 年验证了它的价值。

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
引擎级路由显式归属 + 兜底 (yt-dlp); 声明式 URL 匹配只在自研引擎内部多站点时才引入。