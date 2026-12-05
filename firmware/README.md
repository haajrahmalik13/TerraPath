# ESP32 wiring and upload

Use an ESP32-S3-N16R8, the previously working USB data port and Arduino IDE with **ESP32S3 Dev Module** selected. Install Adafruit BMP280 Library, Adafruit BME280 Library, Adafruit VL53L0X and their dependencies. Select USB CDC On Boot as appropriate for the board.

With USB unplugged, wire at 3.3 V and verify the breakout labels:

| ESP32-S3 | BMP/BME280 | VL53L0X |
| --- | --- | --- |
| 3V3 | VCC | VCC |
| GND | GND | GND |
| GPIO 8 | SDA | SDA |
| GPIO 9 | SCL | SCL |

For BMP/BME boards, keep CSB high for I2C and use SDO low for address `0x76` or high for `0x77`. The distance sensor uses `0x29`. Do not feed 5 V into an ESP32 GPIO. Verify the particular breakout's voltage requirements before powering it.

Upload [ClimaPath.ino](ClimaPath.ino), open Serial Monitor at 115200 and expect newline-delimited JSON such as `{"t":1250,"tempC":23.41,"mm":null}`. `null` means that channel is unavailable; it is never fabricated as zero. Temperature and distance initialize independently, so one working sensor remains useful.

In the browser, close Serial Monitor before clicking **Connect USB**. The frontend accepts temperature and distance packets, keeps channels independent, marks them stale after three seconds, supports 20-sample distance calibration, recording/replay, simulated fallback and JSON export. Use a broad dry target or approved cup/float; any dry-target depth is explicitly simulated floodwater. Physical verification of this wiring is still pending.
