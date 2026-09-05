# cli 开发任务
default:
    @just --list

# 编译
build:
    cargo build -p cli

# 启动桌面 GUI
gui *args:
    cargo run -q -p app -- {{args}}

# 通用下载: just run <url> [附加参数...]
# 例: just run "https://youtu.be/xxx" -o tmp --proxy http://127.0.0.1:7890
run url *args:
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

# 提取单个视频的音频 (音频流无损直拷, 不重编码): just audio <视频文件> [输出文件]
# 容器按音频编码自动选择: aac→m4a / opus→opus / mp3→mp3 / vorbis→ogg / flac→flac
# 默认输出与源同目录同名
audio file out='':
    #!/usr/bin/env bash
    set -euo pipefail
    src={{quote(file)}}
    out={{quote(out)}}
    codec=$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name -of csv=p=0 "$src")
    case "$codec" in
        aac)    ext=m4a  ;;
        opus)   ext=opus ;;
        mp3)    ext=mp3  ;;
        vorbis) ext=ogg  ;;
        flac)   ext=flac ;;
        *) echo "错误: 音频编码 '$codec' 的无损直拷容器未配置, 请手动处理" >&2; exit 1 ;;
    esac
    [ -n "$out" ] || out="${src%.*}.${ext}"
    mkdir -p "$(dirname "$out")"
    ffmpeg -hide_banner -loglevel error -y -i "$src" -vn -c:a copy "$out"
    echo "[audio] $codec → $out"
