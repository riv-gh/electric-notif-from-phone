import { exec } from "child_process";
import { promisify } from "util";
import https from "https";
import dotenv from "dotenv";


dotenv.config();
// 🔧 Настройки Telegram
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const CHAT_ID = process.env.CHAT_ID;


const execAsync = promisify(exec);


// const batteryStatusCommand = "termux-battery-status";
const batteryStatusCommand = "./termux-battery-status_mock.sh";

let lastPlugged = null;

async function getBatteryStatus() {
  try {
    const { stdout } = await execAsync(batteryStatusCommand);
    const data = JSON.parse(stdout);
    // const data = {
    // "health": "GOOD",
    // "percentage": 87,
    // "plugged": "PLUGGED_AC",
    // "status": "CHARGING",
    // "temperature": 320,
    // "current": 500
    // };
    return {
      plugged: data.plugged,
      percentage: data.percentage,
      status: data.status,
    };
  } catch (error) {
    console.error("Ошибка получения батареи:", error);
    return null;
  }
}

async function sendTelegramMessage(text) {
  return new Promise((resolve, reject) => {
    const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
    const payload = JSON.stringify({
      chat_id: CHAT_ID,
      text,
      parse_mode: "Markdown",
    });

    const req = https.request(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(payload),
      },
    }, (res) => {
      res.on("data", () => {}); // игнорируем тело ответа
      res.on("end", resolve);
    });

    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

async function checkBattery() {
  const status = await getBatteryStatus();
  if (!status) return;

  const isPlugged = status.plugged !== "UNPLUGGED";

//   if (lastPlugged === null) {
//     lastPlugged = isPlugged;
//     return;
//   }

  if (isPlugged !== lastPlugged) {
    const action = isPlugged ? "🔌✅" : "🔌❌";
    // const message = `${action}\nУровень заряда телефона: *${status.percentage}%*`;
    // await sendTelegramMessage(message);
    await sendTelegramMessage(action);
    lastPlugged = isPlugged;
  }
}

// Проверяем каждые 15 секунд
// setInterval(checkBattery, 15000);
checkBattery();