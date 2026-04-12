-- Double-click launcher for Self-Web (Next.js dev：页面与 API 同进程).
-- 若 :3000 已有监听则先结束再启动，避免重复实例；就绪后打开浏览器。

set projectPath to "/Users/yuchao/Documents/GitHub/Self-Web"
set targetUrl to "http://localhost:3000"
set logFile to "/tmp/self_web_dev.log"

set shellScript to "set -e; " & ¬
	"export PATH=\"/opt/homebrew/bin:/usr/local/bin:$PATH\"; " & ¬
	"export NVM_DIR=\"$HOME/.nvm\"; " & ¬
	"[ -s \"$NVM_DIR/nvm.sh\" ] && . \"$NVM_DIR/nvm.sh\" || true; " & ¬
	"cd " & quoted form of projectPath & "; " & ¬
	"if [ ! -d node_modules ]; then npm install; fi; " & ¬
	"pids=$(lsof -ti :3000 -sTCP:LISTEN 2>/dev/null || true); " & ¬
	"if [ -n \"$pids\" ]; then kill $pids 2>/dev/null || true; sleep 1; fi; " & ¬
	"nohup npm run dev > " & quoted form of logFile & " 2>&1 & "

do shell script shellScript

set ready to false
repeat with i from 1 to 45
	try
		do shell script "curl -fsS " & quoted form of targetUrl & " >/dev/null 2>&1"
		set ready to true
		exit repeat
	on error
		delay 1
	end try
end repeat

if ready then
	do shell script "open " & quoted form of targetUrl
else
	display dialog "服务未在45秒内启动。可查看日志：" & return & logFile buttons {"OK"} default button "OK"
end if
