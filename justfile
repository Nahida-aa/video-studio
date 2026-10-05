# cli 开发任务
default:
    @just --list

# 编译
build:
    cargo build -p cli

# 启动桌面 GUI
gui *args:
    cargo run -q -p app -- {{args}}

# 统计目录下音视频总时长: just total-duration <目录> [--files] [--json]
# 默认递归子目录; 纯音频也能统计 (不像拼接用的探测要求有视频流)
total-duration dir *args:
    cargo run -q -p tools --bin total-duration -- "{{dir}}" {{args}}

# 通用下载: just run <url> [附加参数...]
# 例: just run "https://youtu.be/xxx" -o tmp --proxy http://127.0.0.1:7890
download url *args:
    cargo run -q -p cli -- download "{{url}}" {{args}}

# YouTube 测试链接 (已验证可用)
yt *args:
    cargo run -q -p cli -- download "https://youtube.com/shorts/3d3Z_lb90No?si=SHSzJrTVG1Cf10Ts" {{args}}

# 仅元信息, 不下载视频
info url:
    cargo run -q -p cli -- download --content info "{{url}}"

# 仅视频, 不抓元信息
video url:
    cargo run -q -p cli -- download --content video "{{url}}"

# 按自然序把目录下视频拼成一个文件 (参数一致无损直拼, 不一致统一画布重编码)
# 缺集默认停止 (--allow-gap 例外); 输出默认 <目录>/out/<目录名>.mp4, -o 可换输出目录
# 例: just concat "~/下载/深宫团宠，猫狗皇子皆是我的心头崽（30集）" [--dry-run] [--force-reencode]
concat dir *args:
    cargo run -q -p tools --bin concat -- "{{dir}}" {{args}}

# 提取单个视频的音频: just extract-audio <视频文件> [输出文件] [-f <编码>]
# 默认无损直拷 (不重编码); 容器按编码自动选: aac→m4a / opus→opus / mp3→mp3 / vorbis→ogg / flac→flac
# -f 指定目标编码 (aac|mp3|opus|vorbis|flac) 时重编码, 与源同编码仍直拷
extract-audio file *args:
    cargo run -q -p tools --bin extract-audio -- "{{file}}" {{args}}

# 把多格漫画长图切成紧致子图 (vision-lab 的 ocr-layout, 跨仓库调用)
# 默认输出 <目录>/out/; --mode sprite|free|auto (默认 auto: 组内等大 → sprite, 否则 free)
# 检测信号: 默认 content(195=暗内容); --frame 用非白(245)切整张卡片、0 白边、亮背景鲁棒
# 总出 <name>_preview_<生效模式>.png 带框原图供人工核对, 裁剪子图为 <name>_<序号>.png
# 例: just split "data/原神/心脏弱真君/2026/09/03" --frame
split dir *args:
    cargo run -q --manifest-path /home/aa/repos/ai_ls/vision-lab/Cargo.toml -p ocr_layout --example split-panels -- "{{dir}}" {{args}}
