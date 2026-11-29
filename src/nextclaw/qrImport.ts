/**
 * 扫码填充账号：拍二维码 → 解码 → 解析出用户名密码。
 *
 * 解析是纯函数，单独可测；解码与取文件依赖 DOM，路径已在两端真机探测验证
 * （output/qr-import-probe-20261129/report.md）。全程不 log payload/密码。
 */
import jsQR from "jsqr";

export interface QrCredentials {
  username: string;
  password: string;
}

const hasControlChar = (value: string): boolean => {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
};

/**
 * payload 形如 `nextclaw-sync:v1:<username>:<password>`。
 * 密码可能含 `:`，第三段之后整体 join 回来，不能只取第四段。
 */
export const parseQrPayload = (raw: string): QrCredentials | null => {
  const parts = raw.trim().split(":");
  if (parts.length < 4) return null;
  if (parts[0] !== "nextclaw-sync" || parts[1] !== "v1") return null;

  const username = parts[2].trim();
  const password = parts.slice(3).join(":").trim();
  if (username === "" || password === "") return null;
  if (hasControlChar(username) || hasControlChar(password)) return null;

  return { username, password };
};

/**
 * 相机照片不能原尺寸直解：实测 3264px 翻拍原图与 2048px 均无果、1024px 命中。
 * 小图（长边 ≤1280）原尺寸即可；大图按梯度降采样，命中即停。
 */
export const decodeQrImageFile = async (file: File): Promise<string | null> => {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image", // 相机 JPEG 的方向在 EXIF 里，先转正
  });
  try {
    const longEdge = Math.max(bitmap.width, bitmap.height);
    const targets = longEdge <= 1280 ? [longEdge] : [2048, 1024, 768, 512];
    for (const max of targets) {
      const scale = Math.min(1, max / longEdge);
      const w = Math.round(bitmap.width * scale);
      const h = Math.round(bitmap.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(bitmap, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const result = jsQR(imageData.data, w, h, {
        inversionAttempts: "attemptBoth",
      });
      if (result?.data) return result.data;
    }
    return null;
  } finally {
    bitmap.close();
  }
};

/**
 * 委托系统相机拍一张（capture 在桌面端被忽略，自然退化为选图片文件）。
 * 必须在用户点击的同步调用栈里创建并 click——中间一旦 await 就丢失
 * 用户激活，Android 会静默不弹（探测已证）。
 */
export const captureQrFile = (): Promise<File | null> =>
  new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.setAttribute("capture", "environment");
    input.style.display = "none";

    const finish = (file: File | null) => {
      input.remove();
      resolve(file);
    };
    input.addEventListener("change", () => finish(input.files?.[0] ?? null));
    input.addEventListener("cancel", () => finish(null));

    document.body.appendChild(input);
    input.click();
  });
