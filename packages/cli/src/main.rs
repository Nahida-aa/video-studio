use std::path::PathBuf;

use anyhow::Context;
use clap::{Parser, Subcommand, ValueEnum};
use download::{DownloadContent, DownloadOpts};

#[derive(Parser)]
#[command(name = "video-studio", version, about = "视频下载与处理工具箱")]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Clone, Copy, ValueEnum)]
enum Content {
    /// 视频 + 元信息 (ytdlp_info.json)
    All,
    /// 仅视频
    Video,
    /// 仅元信息, 不下载视频
    Info,
}

impl From<Content> for DownloadContent {
    fn from(c: Content) -> Self {
        match c {
            Content::All => DownloadContent::All,
            Content::Video => DownloadContent::Video,
            Content::Info => DownloadContent::Info,
        }
    }
}

#[derive(Subcommand)]
enum Command {
    /// 下载视频 (引擎自适应: YouTube/Bilibili/TikTok 走 yt-dlp, 宝宝巴士走自研 SSR 直链)
    Download {
        /// 视频链接 (支持 youtube.com/youtu.be、bilibili.com/b23.tv、tiktok.com、
        /// babybus.com; 其他站点交 yt-dlp 兜底)
        url: String,
        /// 输出根目录 (实际落盘 <root>/<组名>/<视频ID>/; --content video 时无组名层)
        #[arg(short, long, default_value = "downloads")]
        out: PathBuf,
        /// 下载内容
        #[arg(short, long, value_enum, default_value_t = Content::All)]
        content: Content,
        /// Netscape 格式 cookie 文件 (兜底 env VIDEO_STUDIO_COOKIES; 宝宝巴士引擎忽略)
        #[arg(long)]
        cookies: Option<PathBuf>,
        /// 代理地址, 如 http://127.0.0.1:7890 (兜底 env VIDEO_STUDIO_PROXY; 宝宝巴士引擎忽略)
        #[arg(long)]
        proxy: Option<String>,
        /// 合集取第几集, 如 1-2 / 3 / -5 (yt-dlp 站点透传; 宝宝巴士列表页在驱动层
        /// 切片; 默认取 URL 里 list=/p= 参数, 都没有则单视频)
        #[arg(long)]
        playlist_items: Option<String>,
        /// 产物已存在时强制重新下载 (默认跳过已存在的完整视频, 元信息仍刷新)
        #[arg(long)]
        overwrite: bool,
    },
}

impl Command {
    fn run(self) -> anyhow::Result<()> {
        match self {
            Command::Download {
                url,
                out,
                content,
                cookies,
                proxy,
                playlist_items,
                overwrite,
            } => {
                let cookies = cookies.or_else(|| env_path("VIDEO_STUDIO_COOKIES"));
                let proxy = proxy.or_else(|| env_str("VIDEO_STUDIO_PROXY"));
                let opts = DownloadOpts {
                    url,
                    out_dir: out,
                    content: content.into(),
                    cookies,
                    proxy,
                    playlist_items,
                    overwrite,
                    // CLI 不需要进度回调，库自己用 indicatif 渲染。
                    ..Default::default()
                };
                // 列表页枚举条目逐条下载 (playlist_items 可切片), 单视频 URL 退化为一条
                let results = download::download(&opts).context("下载失败")?;
                for result in &results {
                    if let Some(info) = &result.info_path {
                        eprintln!("[{}] 元信息: {}", result.source, info.display());
                    }
                    if let Some(base) = &result.base_info_path {
                        eprintln!("[{}] base_info: {}", result.source, base.display());
                    }
                    eprintln!(
                        "[{}] {}完成{}",
                        result.source,
                        if opts.content == DownloadContent::Info {
                            "元信息"
                        } else {
                            "下载"
                        },
                        result
                            .video_id
                            .as_deref()
                            .map(|id| format!(" ({id})"))
                            .unwrap_or_default()
                    );
                    println!("{}", result.path.display());
                }
                Ok(())
            }
        }
    }
}

fn env_path(key: &str) -> Option<PathBuf> {
    env_str(key).map(PathBuf::from)
}

fn env_str(key: &str) -> Option<String> {
    std::env::var(key).ok().filter(|v| !v.is_empty())
}

fn main() {
    let cli = Cli::parse();
    if let Err(e) = cli.command.run() {
        eprintln!("错误: {e:#}");
        std::process::exit(1);
    }
}
