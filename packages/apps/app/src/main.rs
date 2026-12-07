//! 桌面 GUI 暂时停用：GPUI 依赖已移除，原代码保留供以后决策。
//! 恢复时需重新引入 gpui / ui-gpui / gpui_platform 及 workspace patch。

// //! video-studio 的桌面 GUI。
// //!
// //! 关键约束：`download::download()` 是**同步阻塞**的（内部 blocking 读 yt-dlp 的
// //! stderr），直接在 UI 线程调用会冻屏。所以这里把它丢进 `std::thread::spawn`，
// //! 进度通过 `DownloadOpts::on_progress` 回调 + `futures::channel::mpsc` 送回
// //! UI 线程更新视图。
// 
// use std::path::PathBuf;
// use std::sync::Arc;
// 
// use download::{DownloadContent, DownloadOpts};
// use futures::StreamExt;
// use futures::channel::mpsc::{UnboundedSender, unbounded};
// use gpui::{
//     App, Bounds, Context, Entity, Focusable, Render, SharedString, Window, WindowBounds,
//     WindowOptions, div, prelude::*, px, rgb, size,
// };
// use gpui_platform::application;
// use ui_gpui::{Button, InputState, Slider, SliderState, SliderValue, bind_input_keys};
// 
// /// 后台下载线程 → UI 线程的消息。
// enum Msg {
//     /// 下载百分比 0..100。
//     Progress(f32),
//     /// 下载结束（成功或失败；列表页 URL 为多条）。
//     Done(anyhow::Result<Vec<download::DownloadResult>>),
// }
// 
// /// 展示用的结果摘要（不直接持有 `DownloadResult`：它没有 Clone）。
// struct ResultInfo {
//     source: String,
//     group: Option<String>,
//     video_id: Option<String>,
//     path: PathBuf,
// }
// 
// struct DownloadView {
//     url_input: Entity<InputState>,
//     out_dir: PathBuf,
//     /// 复用 Slider 当只读进度条（`disabled(true)` + 外部 set_value）。
//     progress: Entity<SliderState>,
//     status: SharedString,
//     downloading: bool,
//     result: Option<ResultInfo>,
// }
// 
// impl DownloadView {
//     fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
//         let url_input = cx.new(|cx| {
//             InputState::new(cx).placeholder("粘贴 YouTube / Bilibili / TikTok 视频链接…")
//         });
//         let progress = cx.new(|_| SliderState::new().min(0.).max(100.).disabled(true));
// 
//         let view = Self {
//             url_input,
//             out_dir: PathBuf::from("downloads"),
//             progress,
//             status: "就绪".into(),
//             downloading: false,
//             result: None,
//         };
//         view.url_input.focus_handle(cx).focus(window, cx);
//         view
//     }
// 
//     /// 当前下载百分比。
//     fn percent(&self, cx: &App) -> f32 {
//         match self.progress.read(cx).value() {
//             SliderValue::Single(v) => v,
//             SliderValue::Range(start, _) => start,
//         }
//     }
// 
//     fn start_download(&mut self, window: &mut Window, cx: &mut Context<Self>) {
//         if self.downloading {
//             return;
//         }
//         let url = self.url_input.read(cx).value().trim().to_string();
//         if url.is_empty() {
//             self.status = "请先填写视频链接".into();
//             cx.notify();
//             return;
//         }
// 
//         let (tx, mut rx) = unbounded::<Msg>();
//         let progress_tx: UnboundedSender<Msg> = tx.clone();
// 
//         let opts = DownloadOpts {
//             url,
//             out_dir: self.out_dir.clone(),
//             content: DownloadContent::All,
//             on_progress: Some(Arc::new(move |pct: f32| {
//                 // 通道关闭（UI 已退出）时忽略即可，不能让它 panic。
//                 let _ = progress_tx.unbounded_send(Msg::Progress(pct));
//             })),
//             ..Default::default()
//         };
// 
//         self.downloading = true;
//         self.result = None;
//         self.status = "获取元信息…".into();
//         self.progress.update(cx, |p, cx| p.set_value(0., cx));
//         cx.notify();
// 
//         std::thread::spawn(move || {
//             let result = download::download(&opts);
//             let _ = tx.unbounded_send(Msg::Done(result));
//         });
// 
//         // 在 UI 线程消费后台消息。`spawn_in` 绑定窗口：关窗即取消，不会泄漏。
//         cx.spawn_in(window, async move |this, cx| {
//             while let Some(msg) = rx.next().await {
//                 this.update(cx, |view, cx| view.handle_msg(msg, cx))?;
//             }
//             anyhow::Ok(())
//         })
//         .detach();
//     }
// 
//     fn handle_msg(&mut self, msg: Msg, cx: &mut Context<Self>) {
//         match msg {
//             Msg::Progress(pct) => {
//                 self.progress.update(cx, |p, cx| p.set_value(pct, cx));
//                 self.status = SharedString::from(format!("下载中 {pct:.0}%"));
//                 eprintln!("[gui] 进度 {pct:.0}%");
//             }
//             Msg::Done(results) => {
//                 self.downloading = false;
//                 match results {
//                     Ok(rs) => {
//                         let count = rs.len();
//                         let mut it = rs.into_iter();
//                         if let Some(first) = it.next() {
//                             self.status = if count == 1 {
//                                 "下载完成".into()
//                             } else {
//                                 SharedString::from(format!("下载完成 ({count} 条)"))
//                             };
//                             eprintln!("[gui] 完成，落盘 {}", first.path.display());
//                             self.result = Some(ResultInfo {
//                                 source: first.source.to_string(),
//                                 group: first.group,
//                                 video_id: first.video_id,
//                                 path: first.path,
//                             });
//                             for r in it {
//                                 eprintln!("[gui] 完成，落盘 {}", r.path.display());
//                             }
//                         } else {
//                             self.status = "完成，但没有成功条目".into();
//                         }
//                     }
//                     Err(e) => {
//                         eprintln!("[gui] 失败：{e:#}");
//                         self.status = SharedString::from(format!("失败：{e:#}"));
//                     }
//                 }
//             }
//         }
//         cx.notify();
//     }
// 
//     fn pick_out_dir(&mut self, window: &mut Window, cx: &mut Context<Self>) {
//         cx.spawn_in(window, async move |this, cx| {
//             let picked = rfd::AsyncFileDialog::new()
//                 .set_title("选择输出目录")
//                 .pick_folder()
//                 .await;
//             if let Some(dir) = picked {
//                 this.update(cx, |view, cx| {
//                     view.out_dir = dir.path().to_path_buf();
//                     cx.notify();
//                 })?;
//             }
//             anyhow::Ok(())
//         })
//         .detach();
//     }
// }
// 
// impl Render for DownloadView {
//     fn render(&mut self, _window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
//         const MUTED: u32 = 0x6c7086;
//         let downloading = self.downloading;
//         let pct = self.percent(cx);
// 
//         let mut root = div()
//             .size_full()
//             .flex()
//             .flex_col()
//             .gap_4()
//             .p_5()
//             .bg(rgb(0x11111b))
//             .text_color(rgb(0xcdd6f4))
//             .text_size(px(14.))
//             .child(div().text_size(px(20.)).child("video-studio"))
//             .child(
//                 div()
//                     .flex()
//                     .flex_col()
//                     .gap_1()
//                     .child(div().text_color(rgb(MUTED)).child("视频链接"))
//                     .child(self.url_input.clone()),
//             )
//             .child(
//                 div()
//                     .flex()
//                     .flex_col()
//                     .gap_1()
//                     .child(div().text_color(rgb(MUTED)).child("输出目录"))
//                     .child(
//                         div()
//                             .flex()
//                             .flex_row()
//                             .gap_2()
//                             .items_center()
//                             .child(
//                                 div()
//                                     .flex_1()
//                                     .child(self.out_dir.display().to_string()),
//                             )
//                             .child(
//                                 Button::new("pick-out-dir")
//                                     .label("选择…")
//                                     .disabled(downloading)
//                                     .on_click(cx.listener(|this, _, window, cx| {
//                                         this.pick_out_dir(window, cx)
//                                     })),
//                             ),
//                     ),
//             )
//             .child(
//                 Button::new("download")
//                     .label(if downloading { "下载中…" } else { "下载" })
//                     .primary()
//                     .disabled(downloading)
//                     .on_click(cx.listener(|this, _, window, cx| {
//                         this.start_download(window, cx)
//                     })),
//             )
//             .child(
//                 div()
//                     .flex()
//                     .flex_row()
//                     .gap_3()
//                     .items_center()
//                     // SliderState 自身不渲染视觉，必须用 `Slider::new(&state)`。
//                     .child(div().flex_1().child(Slider::new(&self.progress)))
//                     .child(div().w(px(56.)).child(format!("{pct:.0}%"))),
//             )
//             .child(div().text_color(rgb(MUTED)).child(self.status.clone()));
// 
//         if let Some(info) = &self.result {
//             root = root.child(
//                 div()
//                     .flex()
//                     .flex_col()
//                     .gap_1()
//                     .mt_2()
//                     .child(div().child(format!("来源：{}", info.source)))
//                     .child(div().child(format!(
//                         "组名：{}",
//                         info.group.as_deref().unwrap_or("（无）")
//                     )))
//                     .child(div().child(format!(
//                         "视频 ID：{}",
//                         info.video_id.as_deref().unwrap_or("（无）")
//                     )))
//                     .child(div().child(format!("落盘：{}", info.path.display()))),
//             );
//         }
// 
//         root
//     }
// }
// 
// fn main() {
//     application().run(|cx: &mut App| {
//         // 输入框的按键绑定（退格/移动/粘贴等），必须在开窗口前装上。
//         bind_input_keys(cx);
// 
//         let bounds = Bounds::centered(None, size(px(760.0), px(520.0)), cx);
//         let window = cx
//             .open_window(
//                 WindowOptions {
//                     window_bounds: Some(WindowBounds::Windowed(bounds)),
//                     ..Default::default()
//                 },
//                 |window, cx| cx.new(|cx| DownloadView::new(window, cx)),
//             )
//             .expect("打开窗口失败");
// 
//         window
//             .update(cx, |_, _, cx| cx.activate(true))
//             .expect("更新窗口失败");
//     });
// }

fn main() {
    eprintln!("桌面 GUI 已停用（gpui 依赖已移除）");
}
