# 🔍 Logic Analysis: create-patient.spec.ts

## ภาพรวม (Overview)

`tests/create-patient.spec.ts` เป็น **Playwright E2E Test Script** ที่ทำการทดสอบกระบวนการ **สร้างผู้ป่วยใหม่** ในระบบ Cortex (เวชระเบียน) แบบ end-to-end ตั้งแต่ login จนถึง submit ฟอร์ม

---

## แผนผังความสัมพันธ์ของไฟล์ (File Dependency Map)

```mermaid
graph TD
    A["create-patient.spec.ts<br/>(Test Script หลัก)"] -->|import loginToCortex| B["helpers/playwright-helpers.ts<br/>(Reusable Login Function)"]
    A -->|import test, expect| C["@playwright/test<br/>(Playwright Framework)"]
    B -->|import Page, expect| C
    B -->|อ่าน process.env.CORTEX_URL| D[".env<br/>(Environment Variables)"]
    A -->|อ่าน process.env.CORTEX_URL| D
    E["playwright.config.ts<br/>(Global Config)"] -->|dotenv.config โหลด| D
    E -->|กำหนด testDir, timeout, baseURL| A
    
    style A fill:#4CAF50,color:#fff,stroke:#388E3C
    style B fill:#2196F3,color:#fff,stroke:#1565C0
    style D fill:#FF9800,color:#fff,stroke:#E65100
    style E fill:#9C27B0,color:#fff,stroke:#6A1B9A
    style C fill:#607D8B,color:#fff,stroke:#37474F
```

> **หมายเหตุ:** Script นี้ **ไม่ได้ใช้** ไฟล์ `helpers/csv-parser.ts`, `data/user.json`, `data/csv-test-cases.csv` หรือ `data/login-data.csv` — ไฟล์เหล่านั้นถูกใช้ใน test อื่นๆ เท่านั้น

---

## ความสัมพันธ์กับไฟล์อื่น (File Dependencies)

### 1. `helpers/playwright-helpers.ts` — ฟังก์ชัน Login

| รายการ | รายละเอียด |
|---|---|
| **Import** | `import { loginToCortex } from '../helpers/playwright-helpers'` (L2) |
| **ฟังก์ชันที่ใช้** | `loginToCortex(page, username, password)` |
| **หน้าที่** | จัดการ Login เข้าระบบ Cortex ทั้งหมด (navigate → กดปุ่ม "ลงชื่อเข้าใช้" → กรอก username/password → submit → redirect ไปหน้า /apps) |

**Logic ของ `loginToCortex` โดยย่อ:**

```mermaid
flowchart TD
    A["เริ่ม loginToCortex(page, username, password)"] --> B{"ตรวจสอบว่า login อยู่แล้วหรือไม่?<br/>ค้นหา text: ยินดีต้อนรับสู่ Cortex"}
    B -->|Login อยู่แล้ว| C["Skip ไปหน้า /apps ทันที"]
    B -->|ยังไม่ Login| D["Navigate ไป CORTEX_URL"]
    D --> E{"มีปุ่ม 'ลงชื่อเข้าใช้' หรือไม่?"}
    E -->|มี| F["กดปุ่ม 'ลงชื่อเข้าใช้'"]
    E -->|ไม่มี| G["ไปหาฟอร์ม login โดยตรง"]
    F --> G
    G --> H{"ฟอร์ม login ปรากฏ?"}
    H -->|ปรากฏ| I["กรอก username + password → Submit"]
    H -->|Redirect ไปแล้ว| C
    I --> J["Navigate ไป /apps"]
    
    style A fill:#4CAF50,color:#fff
    style C fill:#2196F3,color:#fff
    style I fill:#FF9800,color:#fff
```

> **สำคัญ:** `loginToCortex` อ่านค่า `process.env.CORTEX_URL` จากภายในฟังก์ชัน (L7 ของ playwright-helpers.ts)
> Test script ใช้ค่าจาก `process.env.CORTEX_URL` ที่ถูกโหลดจาก `.env` โดย `playwright.config.ts`

---

### 2. `playwright.config.ts` — การตั้งค่า Playwright

| รายการ | รายละเอียด |
|---|---|
| **ไฟล์** | `playwright.config.ts` |
| **บทบาท** | กำหนด config กลางของ Playwright ทั้งโปรเจค |

**ค่าสำคัญที่ส่งผลต่อ create-patient:**

| Config | ค่า | ผลต่อ Test |
|---|---|---|
| `testDir` | `'./tests'` | Playwright ค้นหาไฟล์ `create-patient.spec.ts` จากโฟลเดอร์นี้ |
| `timeout` | `60000` (60 วินาที) | Timeout เริ่มต้น (แต่ test นี้ override เป็น **90 วินาที** ด้วย `test.setTimeout(90000)`) |
| `baseURL` | `process.env.CORTEX_URL` | URL ฐาน |
| `trace` | `'on-first-retry'` | เก็บ trace เมื่อ retry |
| `screenshot` | `'only-on-failure'` | ถ่ายภาพเมื่อ test fail (นอกเหนือจากที่ test ถ่ายเอง) |
| `video` | `'retain-on-failure'` | เก็บ video เมื่อ test fail |
| `projects` | Chromium only | รันบน Desktop Chrome เท่านั้น |

---

### 3. `.env` — Environment Variables

| รายการ | รายละเอียด |
|---|---|
| **ไฟล์** | `.env` |
| **โหลดโดย** | `playwright.config.ts` ผ่าน `dotenv.config()` (L6 ของ playwright.config.ts) |

**ค่าที่เกี่ยวข้องกับ test นี้:**

| ค่า .env | ค่าจริง | การใช้งาน |
|---|---|---|
| `CORTEX_URL` | `https://dev-x.cortexcloud.co/cortex` | ใช้ผ่าน `process.env.CORTEX_URL` ใน test และ helpers |

---

## Flow การทำงาน Step-by-Step (ทั้ง 6 ขั้นตอน)

```mermaid
flowchart TD
    START["🚀 เริ่ม Test<br/>setTimeout = 90s"] --> S1
    
    subgraph S1["Step 1: Login"]
        S1A["อ่าน CORTEX_URL จาก .env"] --> S1B["เรียก loginToCortex()<br/>username: User1<br/>password: MyPassw0rd"]
    end
    
    S1 --> S2
    
    subgraph S2["Step 2: เปิดเวชระเบียน"]
        S2A["Navigate ไป /cortex/apps"] --> S2B["คลิก 'เวชระเบียน'"]
    end
    
    S2 --> S3
    
    subgraph S3["Step 3: เข้า iframe"]
        S3A["หา iframe ที่ src มี '/reception/'"]
    end
    
    S3 --> S4
    
    subgraph S4["Step 4: กดสร้างผู้ป่วยใหม่"]
        S4A["คลิก 'สร้างผู้ป่วยใหม่'"] --> S4B["รอฟอร์มแสดง"]
    end
    
    S4 --> S5
    
    subgraph S5["Step 5: กรอกข้อมูลผู้ป่วย"]
        direction TB
        F1["5.1 เลขบัตร ปชช. (สร้างอัตโนมัติ)"]
        F2["5.2 คำนำหน้า: นาย"]
        F3["5.3 ชื่อ: สมศักดิ์"]
        F4["5.4 นามสกุล: รักดี"]
        F5["5.5 เพศ: ชาย"]
        F6["5.6 วันเกิด: 25/08/2533"]
        F7["5.7 อายุ: 35"]
        F8["5.8 ที่อยู่: 99/9 หมู่ 2"]
        F9["5.9 ตำบล: ค้นหา 'ในเมือง'"]
        F10["5.10 บ้านเดียวกัน (copy ที่อยู่)"]
        F11["5.11 เบอร์โทร: 0812345678"]
        F12["5.12 ผู้ให้ข้อมูล: ผู้ป่วย"]
        F1 --> F2 --> F3 --> F4 --> F5 --> F6 --> F7 --> F8 --> F9 --> F10 --> F11 --> F12
    end
    
    S5 --> S6
    
    subgraph S6["Step 6: Submit"]
        S6A["คลิก 'บันทึก'"] --> S6B["รอ 6 วินาที"] --> S6C["📸 Screenshot"]
    end
    
    style START fill:#4CAF50,color:#fff
    style S6 fill:#2196F3,color:#fff
```

---

## รายละเอียดแต่ละ Step

### Step 1: Login

```typescript
const cortexUrl = process.env.CORTEX_URL || 'https://dev-x.cortexcloud.co/cortex';
await page.goto(cortexUrl);
await loginToCortex(page, 'User1', 'MyPassw0rd');
```

- อ่านค่า `CORTEX_URL` จาก `.env` ผ่าน `process.env`
- เรียก `loginToCortex()` จาก helper
- Username/Password ถูก **hardcode** ไว้ในตัว test

---

### Step 2: เปิดแอป "เวชระเบียน"

```typescript
await page.goto(`${cortexUrl}/apps`);
const receptionApp = page.locator('text="เวชระเบียน"').first();
await receptionApp.click();
```

- Navigate ไปหน้า `/cortex/apps`
- ค้นหาข้อความ `"เวชระเบียน"` แล้วคลิก

---

### Step 3: เข้าถึง iframe ของ Reception

```typescript
const formFrame = page.frameLocator('iframe[src*="/reception/"]').first();
```

- ระบบ Cortex ใช้ **iframe** เพื่อ embed หน้า reception ลงในหน้าหลัก
- ใช้ `frameLocator` เพื่อเข้าถึง DOM ภายใน iframe
- ทุกการ interact กับฟอร์มหลังจากนี้จะใช้ `formFrame` แทน `page`

> **⚠️ สำคัญ:** นี่คือจุดสำคัญที่สุดของ script — เนื่องจากฟอร์มอยู่ใน iframe จึงต้องใช้ `formFrame.locator()` ไม่ใช่ `page.locator()` ในการค้นหา elements ภายในฟอร์ม

---

### Step 4: กดปุ่ม "สร้างผู้ป่วยใหม่"

```typescript
const createPatientButton = formFrame.locator('button:has-text("สร้างผู้ป่วยใหม่")').first();
await createPatientButton.click();
```

- ค้นหาปุ่ม `"สร้างผู้ป่วยใหม่"` ภายใน iframe
- รอ visibility สูงสุด 35 วินาที (เผื่อ iframe โหลดช้า)
- หลังจากกดแล้ว → รอ input field `identifyVerification.identify` ปรากฏ

---

### Step 5: กรอกข้อมูลผู้ป่วย

#### 5.1 เลขบัตรประชาชน

ใช้ฟังก์ชัน `generateValidThaiID()` ที่อยู่ภายในไฟล์เอง:

```typescript
function generateValidThaiID(): string {
  let id = '3'; // ขึ้นต้นด้วย 3 (คนไทยเกิดหลัง พ.ศ. 2526)
  for (let i = 0; i < 11; i++) {
    id += Math.floor(Math.random() * 10).toString(); // สุ่ม 11 หลัก
  }
  // คำนวณ checksum digit (หลักที่ 13)
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(id.charAt(i), 10) * (13 - i);
  }
  const checkDigit = (11 - (sum % 11)) % 10;
  return id + checkDigit.toString();
}
```

**Algorithm:** สร้างเลข 13 หลักที่ผ่าน checksum ของบัตรประชาชนไทย
- หลักที่ 1 = `3` (คนไทยเกิดหลัง 2526)
- หลักที่ 2-12 = สุ่ม (0-9)
- หลักที่ 13 = checksum: `(11 - (Σ digit[i] × (13-i)) % 11) % 10`
- ทำให้ **ทุกครั้งที่รัน test จะได้ ID ไม่ซ้ำ** → สามารถสร้างผู้ป่วยใหม่ได้เรื่อยๆ

#### 5.2 คำนำหน้า: นาย

ใช้กลยุทธ์ **3 ระดับ** ในการเลือก dropdown:

```
1. กดปุ่ม trigger (class: _searchbox-trigger-button_1wrks_23)
2. ค้นหา option "นาย" ใน iframe หรือ main page (custom dropdown อาจ render นอก iframe)
3. ถ้าไม่เจอ → fallback ใช้ search input พิมพ์ "นาย" + Enter
4. ถ้ายังไม่เจอ → fallback keyboard: type "นาย" + Enter
```

> **💡 เคล็ดลับ:** Pattern นี้ (ค้นหาทั้งใน iframe และ main page) ถูกใช้ซ้ำกับ Gender (5.5) และ Address (5.9) เช่นกัน เพราะ custom dropdown components ของ Cortex (Radix UI) อาจ render popup/options **นอก iframe** ใน DOM หลัก

#### 5.3-5.4 ชื่อ-นามสกุล

```typescript
formFrame.locator('input[name="firstName"]').fill('สมศักดิ์');
formFrame.locator('input[name="familyName"]').fill('รักดี');
```

ตรงไปตรงมา — ใช้ `name` attribute ในการหา input

#### 5.5 เพศ

ใช้กลยุทธ์ **2 ระดับ**:
1. ถ้าเป็น `<select>` ธรรมดา → `selectOption({ value: 'male' })`
2. ถ้าเป็น custom Radix select → กดปุ่ม trigger (class: `_select-trigger_1u2m1_19`) → หา option "ชาย" ทั้งใน iframe/main page → fallback keyboard

#### 5.6-5.7 วันเกิด + อายุ

```typescript
formFrame.locator('input[name="birthDate"]').fill('25/08/2533'); // พ.ศ.
formFrame.locator('input[name="age"]').fill('35');
```

#### 5.8-5.9 ที่อยู่

- กรอก `"99/9 หมู่ 2"` ใน input `address.officialAddressLine`
- กดปุ่มค้นหาตำบล/อำเภอ/จังหวัด → พิมพ์ `"ในเมือง"` → เลือกตัวเลือกแรก

#### 5.10 บ้านเดียวกัน

กดปุ่ม `"บ้านเดียวกัน"` เพื่อ autofill ที่อยู่ปัจจุบันจากที่อยู่ตามทะเบียนบ้าน

#### 5.11-5.12 เบอร์โทร + ผู้ให้ข้อมูล

```typescript
formFrame.locator('input[name="mobilePhoneNumber"]').fill('0812345678');
formFrame.locator('label:has-text("ผู้ป่วย")').click(); // radio button
```

---

### Step 6: Submit ฟอร์ม

```typescript
const saveButton = formFrame.locator('button[type="submit"]:has-text("บันทึก")').first();
await saveButton.click();
await page.waitForTimeout(6000); // รอ 6 วินาที
await page.screenshot({ path: 'test-results/04-registration-success.png', fullPage: true });
```

---

## Screenshots ที่ถ่ายระหว่าง Test

| ลำดับ | ชื่อไฟล์ | จุดที่ถ่าย |
|---|---|---|
| 1 | `test-results/02-registration-form-loaded.png` | หลังจากฟอร์มโหลดเสร็จ (ก่อนกรอกข้อมูล) |
| 2 | `test-results/03-registration-form-filled.png` | หลังจากกรอกข้อมูลครบ (ก่อน submit) |
| 3 | `test-results/04-registration-success.png` | หลัง submit สำเร็จ |

---

## สรุปความสัมพันธ์กับไฟล์อื่น

| ไฟล์ | ความสัมพันธ์ | ประเภท |
|---|---|---|
| `helpers/playwright-helpers.ts` | ✅ **ใช้โดยตรง** — import `loginToCortex` | Direct dependency |
| `playwright.config.ts` | ✅ **ใช้โดยอ้อม** — กำหนด testDir, timeout, browser | Implicit dependency |
| `.env` | ✅ **ใช้** — ค่า `CORTEX_URL` โหลดผ่าน dotenv | Environment config |
| `helpers/csv-parser.ts` | ❌ **ไม่ใช้** | No relation |
| `data/user.json` | ❌ **ไม่ใช้** (credentials hardcode ใน test) | No relation |
| `data/csv-test-cases.csv` | ❌ **ไม่ใช้** | No relation |
| `data/login-data.csv` | ❌ **ไม่ใช้** | No relation |

---

## Design Patterns ที่ใช้ในสคริปต์

### 1. Dual-Context Locator Pattern (iframe + main page)
ทุก custom dropdown (Title, Gender, Address) จะค้นหา option ทั้ง **ใน iframe** และ **main page** เพราะ Radix UI popup อาจ render นอก iframe:

```typescript
const optionInIframe = formFrame.locator('div[role="option"]:has-text("นาย")');
const optionInMain = page.locator('div[role="option"]:has-text("นาย")');
await Promise.race([
  optionInIframe.waitFor({ state: 'visible', timeout: 3000 }).catch(() => {}),
  optionInMain.waitFor({ state: 'visible', timeout: 3000 }).catch(() => {})
]);
```

### 2. Multi-Level Fallback Strategy
ทุก interaction กับ dropdown ใช้ fallback 3 ระดับ:
1. **ค้นหา option โดยตรง** → คลิก
2. **ค้นหาผ่าน search input** → พิมพ์ + Enter
3. **Keyboard fallback** → type + Enter

### 3. Random Test Data Generation
ใช้ `generateValidThaiID()` เพื่อสร้างเลขบัตรที่ถูกต้องทางคณิตศาสตร์ → ทำให้ test รันซ้ำได้โดยไม่เกิดปัญหา duplicate ID
