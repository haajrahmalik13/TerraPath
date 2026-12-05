#include <Wire.h>
#include <Adafruit_BMP280.h>
#include <Adafruit_BME280.h>
#include <Adafruit_VL53L0X.h>
Adafruit_BMP280 bmp;
Adafruit_BME280 bme;
Adafruit_VL53L0X tof;
int env = 0; bool distanceOK = false;
uint8_t chipID(uint8_t a) {
  Wire.beginTransmission(a); Wire.write(0xD0);
  if (Wire.endTransmission(false) != 0) return 0;
  if (Wire.requestFrom(a, (uint8_t)1) != 1) return 0;
  return Wire.read();
}
void setup() {
  Serial.begin(115200); Wire.begin(8, 9);
  for (uint8_t a : {0x76, 0x77}) {
    uint8_t id = chipID(a);
    if (id == 0x58 && bmp.begin(a)) { env = 1; break; }
    if (id == 0x60 && bme.begin(a, &Wire)) { env = 2; break; }
  }
  Wire.beginTransmission(0x29);
  if (Wire.endTransmission() == 0)
    distanceOK = tof.begin(0x29, false, &Wire);
}
void loop() {
  float temp = env == 1 ? bmp.readTemperature() :
               env == 2 ? bme.readTemperature() : NAN;
  VL53L0X_RangingMeasurementData_t m;
  bool valid = false;
  if (distanceOK) {
    valid = tof.rangingTest(&m, false) == 0 && m.RangeStatus == 0;
  }
  Serial.printf("{\"t\":%lu,\"tempC\":", (unsigned long)millis());
  if (isfinite(temp)) Serial.print(temp, 2); else Serial.print("null");
  Serial.print(",\"mm\":");
  if (valid) Serial.print(m.RangeMilliMeter); else Serial.print("null");
  Serial.println("}"); delay(250);
}
