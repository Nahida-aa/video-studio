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
