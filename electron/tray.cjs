const zlib = require('zlib');
const {Menu, Tray, nativeImage} = require('electron');

// CRC32 helper for generating a self-contained PNG tray icon buffer
const crc32 = (buf) => {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const pngChunk = (type, data) => {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
};

/**
 * Generates a crisp 32x32 indigo-violet circular TaskDot tray icon in memory
 * so the tray always renders cleanly without relying on external .ico files.
 */
const createTrayIcon = () => {
  const size = 32;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const center = (size - 1) / 2;
  const radius = 13.5;

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // PNG filter type 0
    for (let x = 0; x < size; x += 1) {
      const idx = rowStart + 1 + x * 4;
      const dist = Math.hypot(x - center, y - center);

      if (dist <= radius) {
        const t = (x + y) / (size * 2);
        const r = Math.round(99 + (139 - 99) * t);
        const g = Math.round(102 + (92 - 102) * t);
        const b = Math.round(241 + (246 - 241) * t);
        const alpha = dist > radius - 1 ? Math.round((radius - dist) * 255) : 255;

        // Crisp white checkmark pixels in center
        const isCheck =
          (Math.abs(y - (x + 2)) < 1.3 && x >= 9 && x <= 14) ||
          (Math.abs(y - (30 - x)) < 1.3 && x >= 14 && x <= 22);

        if (isCheck && alpha > 200) {
          raw[idx] = 255;
          raw[idx + 1] = 255;
          raw[idx + 2] = 255;
          raw[idx + 3] = 255;
        } else {
          raw[idx] = r;
          raw[idx + 1] = g;
          raw[idx + 2] = b;
          raw[idx + 3] = Math.max(0, Math.min(255, alpha));
        }
      } else {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);

  return nativeImage.createFromBuffer(png);
};

class TaskDotTray {
  constructor({onOpenApp, onToggleWidget, onQuit}) {
    this.onOpenApp = onOpenApp;
    this.onToggleWidget = onToggleWidget;
    this.onQuit = onQuit;
    this.tray = new Tray(createTrayIcon());
    this.tray.setToolTip('TaskDot');
    this.tray.on('click', () => {
      this.onOpenApp();
    });
    this.updateMenu(true);
  }

  updateMenu(widgetVisible) {
    const menu = Menu.buildFromTemplate([
      {
        label: 'Open App',
        click: () => this.onOpenApp(),
      },
      {
        label: widgetVisible ? 'Hide Widget' : 'Show Widget',
        click: () => this.onToggleWidget(),
      },
      {type: 'separator'},
      {
        label: 'Quit',
        click: () => this.onQuit(),
      },
    ]);
    this.tray.setContextMenu(menu);
  }

  destroy() {
    this.tray.destroy();
  }
}

module.exports = {TaskDotTray};
