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

# 把「多张图拼成一张」的上传图精确切成紧致子图，供视频制作使用 (本地 image_tools)
# 白色长缝递归切分 + 连通域兜底; 非白阈值 245, 白缝最小 4px, 桥接默认 4px
# 总出 <name>_preview.png 带框原图供人工核对, 裁剪子图为 <name>-<序号>.png (零多余白边)
# 例: just split "assets/原神/心脏弱真君/09/12"
split dir *args:
    cargo run -q -p image_tools --bin split -- "{{dir}}" {{args}}
