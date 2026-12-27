# cli 开发任务
default:
    @just --list

# 编译
build:
    cargo build -p cli

# 桌面 GUI 已停用 (gpui 依赖移除, app/src/main.rs 原代码注释保留)
# gui *args:
#     cargo run -q -p app -- {{args}}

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

# ---- 程序化视频渲染（packages/studio，Remotion + KaTeX）----
# 启动 Remotion 可视化预览（浏览器逐帧调试）
studio-dev:
    cd packages/studio && bun run dev

# 渲染单帧截图做排版抽检（输出路径相对仓库根）: just studio-still LogarithmIntro 1050 tmp/studio_check/s4.png
studio-still comp="LogarithmIntro" frame="110" out="tmp/studio_check/still.png":
    cd packages/studio && bunx remotion still src/index.ts {{comp}} "{{justfile_directory()}}/{{out}}" --frame={{frame}} --browser-executable=/usr/bin/chromium

# 导出视频（输出路径相对仓库根）: just studio-render LogarithmIntro out/logarithm_preview.mp4 [--width=960 --height=540]
studio-render comp="LogarithmIntro" out="out/logarithm.mp4" *args:
    cd packages/studio && bunx remotion render src/index.ts {{comp}} "{{justfile_directory()}}/{{out}}" --browser-executable=/usr/bin/chromium {{args}}

# 单句试听（固定参考音 assets/voice/fixed-ref.wav，参数同 LocalDub）
# just studio-say "我们每天都在做乘法。" tmp/voice_test/line01.wav
studio-say text out="tmp/voice_test/line.wav" *args:
    cd packages/studio && bun scripts/tts.ts --text "{{text}}" --ref assets/voice/fixed-ref.wav --out "{{justfile_directory()}}/{{out}}" {{args}}

# 整篇逐句合成（hash 未变则跳过）: just studio-tts narration/logarithm/part1.md
studio-tts md="narration/logarithm/part1.md" out-dir="public/audio/logarithm/part1" *args:
    cd packages/studio && bun scripts/tts.ts --narration "{{md}}" --ref assets/voice/fixed-ref.wav --out-dir "{{out-dir}}" {{args}}

# 从 audio.json 重新生成字幕与音频时间轴（subtitles.ts / audio-track.ts）
studio-timeline:
    python3 packages/studio/scripts/gen_subtitles.py

# 语音后处理体检/修复（去首尾静音、压超长停顿）
# just studio-audio-fix tmp/voice_test/line01.wav [--out ...] [--max-pause 0.6]
studio-audio-fix in *args:
    cd packages/studio && bun scripts/audio_fix.ts --in "{{justfile_directory()}}/{{in}}" {{args}}

# Studio 类型检查
studio-check:
    cd packages/studio && bun run typecheck


