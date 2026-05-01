# 📐 Tài Liệu Tổng Hợp Tailwind CSS — Frontend WebApp `lvmmt`

> **Dự án:** Certified Flavor Restaurant — Frontend Web Application  
> **Framework:** React 19 + Vite  
> **Tailwind CSS Version:** `^3.4.19`  
> **Build Tool:** PostCSS + Autoprefixer  
> **Ngày tổng hợp:** 2026-03-19

---

## 📦 1. Cài Đặt & Cấu Hình

### 1.1. Dependencies (`package.json`)

```json
"devDependencies": {
  "tailwindcss": "^3.4.19",
  "autoprefixer": "^10.4.23",
  "postcss": "^8.5.6"
}
```

### 1.2. PostCSS Configuration (`postcss.config.js`)

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

### 1.3. CSS Entry Point (`src/index.css`)

```css
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Roboto:wght@300;400;500;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;
```

> **Lưu ý:** Dự án import font từ Google Fonts trực tiếp trong `index.css`, sau đó sử dụng các font đó qua Tailwind config (`font-serif`, `font-sans`).

---

## ⚙️ 2. Cấu Hình Tailwind (`tailwind.config.js`)

```js
/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                serif: ['"Playfair Display"', 'serif'],
                sans:  ['"Roboto"', 'sans-serif'],
            },
            colors: {
                'admin-primary': {
                    50:  '#ecfeff',  100: '#cffafe', 200: '#a5f3fc',
                    300: '#67e8f9',  400: '#22d3ee', 500: '#06b6d4',
                    600: '#0891b2',  700: '#0e7490', 800: '#155e75',
                    900: '#164e63',
                },
                'admin-secondary': {
                    50:  '#eff6ff',  100: '#dbeafe', 200: '#bfdbfe',
                    300: '#93c5fd',  400: '#60a5fa', 500: '#3b82f6',
                    600: '#2563eb',  700: '#1d4ed8', 800: '#1e40af',
                    900: '#1e3a8a',
                },
                'receptionist-primary': {
                    50:  '#faf5ff',  100: '#f3e8ff', 200: '#e9d5ff',
                    300: '#d8b4fe',  400: '#c084fc', 500: '#a855f7',
                    600: '#9333ea',  700: '#7e22ce', 800: '#6b21a8',
                    900: '#581c87',
                },
            },
        },
    },
    plugins: [],
}
```

### 2.1. Custom Color Palettes

| Tên Palette              | Màu Gốc TW   | Mô Tả                          | Dùng cho Role        |
|--------------------------|--------------|--------------------------------|----------------------|
| `admin-primary`          | `cyan-*`     | Xanh lam-cyan, tông kỹ thuật số | Admin Panel         |
| `admin-secondary`        | `blue-*`     | Xanh dương, phụ trợ            | Admin Panel          |
| `receptionist-primary`   | `purple-*`   | Tím, dịu dàng                  | Receptionist & Shipper |

### 2.2. Custom Font Families

| Utility Class  | Font              | Ghi Đè Mặc Định Tailwind |
|----------------|-------------------|--------------------------|
| `font-serif`   | Playfair Display  | Override `font-serif`    |
| `font-sans`    | Roboto            | Override `font-sans`     |

---

## 🎨 3. Hệ Thống Màu Sắc Được Sử Dụng

### 3.1. Custom Colors (Defined in Config)

#### Admin Panel — `admin-primary` (Cyan)
```
bg-admin-primary-50      bg-admin-primary-100    bg-admin-primary-200
bg-admin-primary-300     bg-admin-primary-400    bg-admin-primary-500
bg-admin-primary-600     bg-admin-primary-700    bg-admin-primary-800
bg-admin-primary-900

text-admin-primary-400   text-admin-primary-500   text-admin-primary-600
text-admin-primary-700

border-admin-primary-100  border-admin-primary-200  border-admin-primary-300
border-admin-primary-400  

ring-admin-primary-100   ring-admin-primary-200   ring-admin-primary-200/40
ring-admin-primary-200/50  ring-admin-primary-300

hover:bg-admin-primary-50   hover:bg-admin-primary-100
hover:text-admin-primary-400  hover:text-admin-primary-600  hover:text-admin-primary-700
group-hover:text-admin-primary-400

shadow-admin-primary-300/50

from-admin-primary-200   from-admin-primary-400   from-admin-primary-500
to-admin-primary-400     to-admin-primary-600
```

#### Admin Secondary — `admin-secondary` (Blue)
```
to-admin-secondary-500   to-admin-secondary-600
from-admin-secondary-600
```

#### Receptionist / Shipper — `receptionist-primary` (Purple)
```
bg-receptionist-primary-50   bg-receptionist-primary-100  bg-receptionist-primary-200
bg-receptionist-primary-300  bg-receptionist-primary-400  bg-receptionist-primary-500
bg-receptionist-primary-600

text-receptionist-primary-400  text-receptionist-primary-500  text-receptionist-primary-600
text-receptionist-primary-700

border-receptionist-primary-100  border-receptionist-primary-200  border-receptionist-primary-300

ring-receptionist-primary-300/60

hover:bg-receptionist-primary-50

from-receptionist-primary-500    to-receptionist-primary-500
shadow-receptionist-primary-300/50

animate-pulse (dùng với bg-receptionist-primary-400)
```

### 3.2. Standard Tailwind Colors Được Dùng

| Prefix | Shades / Variants Đã Dùng                                                    |
|--------|------------------------------------------------------------------------------|
| `gray` | 50, 100, 200, 300, 400, 500, 600, 700, 800, 900 (text, bg, border, ring)    |
| `red`  | 50, 500, 600 — nút đăng xuất, thông báo lỗi, logo Navbar                    |
| `orange` | 100, 200, 300, 400, 500, 600, 800 — Menu page, toast notification          |
| `green` | 600 — toast success message                                                 |
| `teal` | 400, 500 — Logo "flavor", icon trong Navbar                                 |
| `amber` | 500 — badge thông báo số lượng                                              |
| `white` | trắng nguyên, `/20`, `/40`, `/50`, `/90` — overlay, border nhạt            |
| `black` | `/60`, `/70`, `/80` — overlay backdrop                                       |
| `pink` | 200 — shadow `shadow-pink-200` trong CartPanel                              |
| `yellow` | 300 — icon mặt trời chế độ tối                                             |

### 3.3. Màu Hex Tùy Chỉnh (Dùng `style={}` hoặc class `bg-[...]`)

| Màu Hex         | Nơi Dùng                                    |
|-----------------|---------------------------------------------|
| `#1a1a1a`       | Nền hero section tối                        |
| `#e07b4c`       | Nút CTA hero, badge "Est. since 2026"       |
| `#c4a35a`       | Chữ tiêu đề hero section                    |
| `#FFE2E2`       | Nền top bar navbar (light mode)             |

---

## 📐 4. Hệ Thống Layout

### 4.1. Flexbox

```
flex            flex-1          flex-col        flex-row
flex-wrap       flex-shrink-0   (shrink-0)

items-center    items-start     items-baseline  items-end
justify-center  justify-between justify-start   justify-end  justify-around

gap-1           gap-1.5         gap-2           gap-2.5      gap-3
gap-4           gap-5           gap-6           gap-10       gap-16
gap-[3px]

flex-1          max-w-md        max-w-2xl       max-w-4xl
max-w-7xl       max-w-[1440px]
```

### 4.2. Grid

```
grid                    grid-cols-1             grid-cols-4
md:grid-cols-4          place-items-center
```

### 4.3. Positioning

```
relative        absolute        fixed           sticky

top-0           bottom-0        left-0          right-0
top-1.5         right-1.5       -top-1          -right-1
-top-2          -right-2        -top-5          bottom-8
right-8         bottom-10       left-1/2

inset-0

z-10            z-20            z-40            z-50
z-[100]         z-[110]

-translate-y-1/2   -translate-x-1/2    translate-y-0    translate-y-12
rotate-180          rotate-6            rotate-12
```

### 4.4. Container & Sizing

```
w-full          w-fit           w-1/2           w-5/12      w-7/12
w-8/12          w-full          w-6             w-8         w-9
w-10            w-11            w-12            w-14        w-16
w-20            w-64            w-72            w-80
w-[21px]        w-[400px]

h-screen        h-full          h-16            h-10        h-9
h-px            h-0.5           h-1             h-2         h-3
h-72            h-80            h-auto          h-[120%]
h-[62px]        h-[400px]

min-h-screen
max-w-md        max-w-sm
```

### 4.5. Overflow

```
overflow-hidden         overflow-y-auto         overflow-x-auto
overflow-hidden
```

---

## 🔤 5. Typography

### 5.1. Font Family

```
font-serif      → Playfair Display (custom)
font-sans       → Roboto (custom)
```

### 5.2. Font Size

```
text-xs         text-sm         text-base       text-lg
text-xl         text-2xl        text-3xl        text-4xl
text-5xl        text-6xl        text-7xl

text-[10px]     text-[11px]     text-[10px]

sm:text-3xl     md:text-4xl     md:text-5xl     md:text-6xl
md:text-xl      lg:text-7xl     sm:text-base    sm:text-lg
```

### 5.3. Font Weight

```
font-light      font-medium     font-semibold   font-bold
font-extrabold  font-black
```

### 5.4. Font Style

```
italic          not-italic
```

### 5.5. Letter Spacing / Tracking

```
tracking-tight          tracking-tighter        tracking-wide
tracking-wider          tracking-widest         tracking-[0.2em]
tracking-[0.25em]       tracking-[0.4em]
```

### 5.6. Line Height / Leading

```
leading-none    leading-tight   leading-relaxed  leading-7
```

### 5.7. Text Decoration & Align

```
uppercase       underline       text-center     text-right
text-justify    truncate        line-clamp-2
```

---

## 📏 6. Spacing (Padding & Margin)

### 6.1. Padding

```
p-1    p-2    p-4    p-6    p-8    p-10
px-2   px-3   px-4   px-5   px-6   px-8
py-1   py-2   py-3   py-4   py-8   py-10  py-16  py-20
py-1.5  py-2.5  py-3.5  py-0.5
pl-3   pl-4   pl-10  pl-10
pr-2   pr-3   pr-4
pt-2   pt-4   pt-10  pt-1
pb-1   pb-3   pb-5   pb-20
p-0.5  px-1.5  px-2.5  px-1
```

### 6.2. Margin

```
m-1    mx-auto  mx-2
mb-1   mb-2     mb-3   mb-4   mb-6   mb-8   mb-10  mb-20  mb-28
mt-1   mt-2     mt-3   mt-6   mt-32
ml-auto
```

---

## 🎯 7. Border & Ring

### 7.1. Border Radius

```
rounded-sm      rounded-lg      rounded-xl      rounded-2xl
rounded-full    rounded-r-xl
```

### 7.2. Border Widths & Colors

```
border          border-b        border-t        border-l        border-r
border-2        border-gray-100  border-gray-200  border-gray-700
border-gray-100  border-orange-200  border-orange-300
border-white/40  border-gray-600
border-admin-primary-100   border-admin-primary-200   border-admin-primary-400
border-receptionist-primary-200

border-b-gray-100   border-t-border-gray-100
```

### 7.3. Ring (Focus / Visual Highlight)

```
ring-2          ring-white      ring-admin-primary-100  ring-admin-primary-200
ring-admin-primary-200/40  ring-admin-primary-200/50  ring-admin-primary-300
ring-receptionist-primary-300/60
```

---

## 🌈 8. Backgrounds & Gradients

### 8.1. Solid Backgrounds

```
bg-white            bg-white/90         bg-white/95
bg-gray-50          bg-gray-100         bg-gray-800
bg-gray-900         bg-orange-500       bg-orange-600
bg-red-50           bg-red-500          bg-red-600
bg-teal-400         bg-amber-500        bg-black

bg-admin-primary-50   bg-admin-primary-100  bg-admin-primary-200
bg-admin-primary-500

bg-receptionist-primary-50  bg-receptionist-primary-100
```

### 8.2. Gradient Backgrounds

```
bg-gradient-to-r        bg-gradient-to-br       bg-gradient-to-t
bg-gradient-to-b

from-admin-primary-200  from-admin-primary-400  from-admin-primary-500
from-admin-secondary-600
from-transparent        from-black/80

to-admin-primary-400    to-admin-primary-600
to-admin-secondary-500  to-admin-secondary-600
to-receptionist-primary-500
to-transparent          to-gray-100

via-black/20            via-black/50            via-gray-400/40
via-white               via-orange-900/70
```

### 8.3. Backdrop Effects

```
backdrop-blur-sm
```

### 8.4. Opacity Utilities

```
opacity-0       opacity-60      opacity-100
hover:opacity-70   hover:opacity-80   hover:opacity-90
hover:opacity-95   active:opacity-90  disabled:opacity-50
```

---

## 🎬 9. Animation & Transition

### 9.1. Animations có sẵn

```
animate-pulse           — Nhấp nháy, dùng cho "đang hoạt động" badge (live status)
animate-bounce          — Nảy lên, dùng cho icon và floating cart badge
animate-in              — Entry animation (Tailwind animate-in plugin convention)
fade-in                 — Kết hợp với animate-in
zoom-in-95              — Scale từ 95%, kết hợp với animate-in
```

> **Ví dụ sử dụng:**
> ```jsx
> <div className="animate-in fade-in zoom-in-95 duration-200">...</div>
> <span className="animate-pulse bg-admin-primary-400 rounded-full w-2.5 h-2.5" />
> <span className="animate-bounce bg-red-500 rounded-full text-white">3</span>
> ```

### 9.2. Transitions

```
transition              transition-all          transition-colors
transition-transform    transition-opacity

duration-150            duration-200            duration-300
duration-500            duration-700

ease-out
```

### 9.3. Transforms (Hover & Active)

```
scale-95    scale-105   scale-110
hover:scale-105         hover:scale-110
active:scale-95         group-hover:scale-105   group-hover:scale-110

rotate-180              group-hover:rotate-180
translate-y-12          -translate-y-1/2        translate-y-0
hover:translate-x-..    transition-transform

group-hover:scale-110   (ảnh card menu)
hover:rotate-12         (hình tròn ảnh category)
```

---

## 📱 10. Responsive Design (Breakpoints)

Tailwind breakpoints được dùng là: `sm` (640px), `md` (768px), `lg` (1024px), `xl`

### 10.1. Display Utilities

```
hidden          block           md:block        md:hidden
sm:block        lg:hidden       lg:flex
sm:flex         md:flex         hidden sm:block hidden sm:flex
```

### 10.2. Sizing Responsive

```
sm:w-10         sm:h-10         sm:w-11         sm:h-11
sm:px-6         sm:pl-4         sm:gap-4        sm:gap-5
md:px-10        md:px-12

w-9 sm:w-10     h-9 sm:h-10
text-sm sm:text-base
text-base sm:text-lg
```

### 10.3. Layout Responsive

```
flex-col lg:flex-row            lg:flex-row-reverse
grid-cols-1 md:grid-cols-4
px-6 md:px-12
```

### 10.4. Typography Responsive

```
text-5xl md:text-6xl lg:text-7xl
text-4xl md:text-5xl
text-2xl sm:text-3xl md:text-4xl
text-5xl sm:text-6xl md:text-7xl
```

---

## 🖱️ 11. Tương Tác & Pseudo-Classes

### 11.1. Hover States

```
hover:bg-admin-primary-50       hover:bg-admin-primary-100
hover:bg-receptionist-primary-50
hover:bg-gray-50                hover:bg-gray-100           hover:bg-gray-200
hover:bg-gray-700               hover:bg-red-50             hover:bg-orange-600
hover:bg-teal-50

hover:text-admin-primary-700    hover:text-orange-600       hover:text-red-500
hover:text-gray-200             hover:text-teal-600

hover:border-orange-300

hover:shadow-lg                 hover:shadow-xl
hover:scale-105                 hover:scale-110
hover:ring-admin-primary-300
hover:opacity-70                hover:opacity-75            hover:opacity-80
hover:opacity-90                hover:opacity-95

group-hover:bg-admin-primary-50     group-hover:bg-admin-primary-100
group-hover:text-admin-primary-400  group-hover:text-admin-primary-600
group-hover:scale-105               group-hover:scale-110
group-hover:opacity-100             group-hover:rotate-180  group-hover:w-full
group-hover:block                   group-hover:from-orange-900/70
```

### 11.2. Focus States

```
focus:outline-none
focus:ring-2                    focus:ring-admin-primary-200/40
```

### 11.3. Active States

```
active:scale-95                 active:opacity-90           active:bg-gray-300
```

### 11.4. Disabled States

```
disabled:opacity-50             disabled:opacity-40
```

### 11.5. Group Pattern

```jsx
// Cha có class "group", con dùng "group-hover:" để tương tác liên kết
<div className="group cursor-pointer">
    <img className="group-hover:scale-110 transition-transform duration-700" />
</div>
```

---

## 💀 12. Shadow & Depth

```
shadow-sm       shadow-md       shadow-lg       shadow-xl
shadow-2xl      shadow-inner    shadow-[0_-2px_20px_rgba(...)]

shadow-admin-primary-300/50
shadow-receptionist-primary-300/50
shadow-pink-200

hover:shadow-lg hover:shadow-xl
```

---

## 🏗️ 13. Sử Dụng Theo Role/Component

### 13.1. Admin Panel

| Component           | Classes Đặc Trưng                                                                      |
|---------------------|----------------------------------------------------------------------------------------|
| `Header.jsx`        | `admin-primary-*`, `admin-secondary-*`, `bg-gradient-to-r`, `ring-2`, `shadow-xl`    |
| `Sidebar.jsx`       | `w-64 h-screen fixed`, `bg-gradient-to-r from-admin-primary-200 to-admin-primary-400` |
| `AdminBottomBar.jsx`| `fixed bottom-0 md:hidden`, `bg-gradient-to-br from-admin-primary-400 to-admin-secondary-500` |

### 13.2. Receptionist Panel

| Component              | Classes Đặc Trưng                                                                              |
|------------------------|------------------------------------------------------------------------------------------------|
| `Header.jsx`           | `bg-white/95 backdrop-blur-sm`, `admin-primary-*`, `animate-pulse`, `ring-admin-primary-200/50`|
| Sidebar (Receptionist) | Tương tự Admin nhưng dùng `receptionist-primary-*` cho active state                           |

### 13.3. Shipper Panel

| Component           | Classes Đặc Trưng                                                                                      |
|---------------------|--------------------------------------------------------------------------------------------------------|
| `ShipperTopBar.jsx` | `receptionist-primary-*`, `focus:ring-receptionist-primary-200/40`, `ring-receptionist-primary-300/60`|
| `ShipperBottomBar.jsx`| `shadow-[0_-2px_20px_rgba(147,51,234,0.10)]`, `from-admin-primary-500 to-receptionist-primary-500`   |

### 13.4. Customer (Public) Pages

| Component       | Classes Đặc Trưng                                                                  |
|-----------------|------------------------------------------------------------------------------------|
| `HeroSection`   | `min-h-screen`, `absolute inset-0`, `bg-gradient-to-r`, `max-w-7xl`, `will-change-transform` |
| `MenuPage`      | `font-serif`, `text-orange-*`, `selection:bg-orange-100`, `space-y-36`, `scroll-mt-24`      |
| `Navbar.jsx`    | `sticky top-0 z-50`, `max-w-[1440px]`, dark mode conditionals `isDark ? ... : ...`          |
| `CartPanel.jsx` | `fixed top-0 right-0 max-w-md`, `z-[100]`, `z-[110]`, Framer Motion + Tailwind layout       |
| `LoginPage.jsx` | `min-h-screen grid place-items-center`, `bg-gradient-to-br from-gray-50 via-white to-gray-100` |

---

## 🖌️ 14. Patterns & Kỹ Thuật Nổi Bật

### 14.1. Dark Mode với Conditional Classes

Dự án sử dụng ThemeContext (`isDark` state) thay vì Tailwind `dark:` prefix để switch theme:

```jsx
// Navbar.jsx — Điều kiện theo context isDark
<nav className={`sticky top-0 z-50 border-b shadow-sm transition-colors ${
  isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'
}`}>

// LoginPage.jsx
<div className={`min-h-screen grid place-items-center ${
  isDark ? 'bg-gray-900' : 'bg-gradient-to-br from-gray-50 via-white to-gray-100'
}`}>
```

### 14.2. Scroll Reveal Animation

```jsx
// MenuPage.jsx — IntersectionObserver + Tailwind Transition
const SectionReveal = ({ children }) => {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <div className={`transition-all duration-500 ease-out transform ${
      isVisible ? 'opacity-100 translate-y-0 blur-none'
                : 'opacity-0 translate-y-12 blur-sm'
    }`}>
      {children}
    </div>
  );
};
```

### 14.3. Gradient Buttons (Admin)

```jsx
// Active NavLink trong Sidebar
'bg-gradient-to-r from-admin-primary-200 to-admin-primary-400 text-white shadow-md'

// Admin Bottom Bar FAB Button
'bg-gradient-to-br from-admin-primary-400 to-admin-secondary-500'
```

### 14.4. Floating Action Button (Mobile FAB)

```jsx
// ShipperBottomBar.jsx — FAB nằm nhô lên trên bottom bar
<button className="relative -top-5 w-14 h-14 rounded-full
  bg-gradient-to-br from-admin-primary-500 to-receptionist-primary-500
  shadow-xl shadow-receptionist-primary-300/50
  hover:opacity-95 active:scale-95 transition-all duration-150">
```

### 14.5. Blur Overlay + Glass Effect

```jsx
// Header — Backdrop blur hiệu ứng frosted glass
<header className="h-16 bg-white/95 backdrop-blur-sm border-b ...">
```

### 14.6. Selection Color

```jsx
// MenuPage.jsx — Custom text selection color
<div className="selection:bg-orange-100 selection:text-orange-800">
```

### 14.7. Custom Font Size với `text-[...]`

```jsx
text-[10px]     // label nhỏ
text-[11px]     // role text trong Admin Header
text-[10px]     // tracking badge trong Sidebar
```

### 14.8. Custom Shadow với `shadow-[...]`

```jsx
// Custom shadow rgba cho bottom bars
shadow-[0_-2px_20px_rgba(6,182,212,0.08)]   // Admin bottom bar (cyan)
shadow-[0_-2px_20px_rgba(147,51,234,0.10)]  // Shipper bottom bar (purple)
```

### 14.9. Fixed Sizing Breakpoints

```jsx
// Avatar dùng sm breakpoint cho size khác nhau
className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover"
```

### 14.10. Scroll-mt cho Navigation Anchor

```jsx
// MenuPage — Offset khi scroll đến section qua anchor
<div id={sectionName} className="flex flex-col lg:flex-row ... scroll-mt-24">
```

---

## 📋 15. Bảng Tổng Hợp Tất Cả Các Class Theo Nhóm

### Layout Utilities

| Nhóm          | Class Đã Dùng                                                             |
|---------------|---------------------------------------------------------------------------|
| Display       | `flex`, `grid`, `hidden`, `block`, `inline-block`                        |
| Flex          | `flex-1`, `flex-col`, `flex-row`, `flex-wrap`, `shrink-0`                |
| Align         | `items-center`, `items-start`, `items-baseline`, `justify-between`, `justify-center`, `justify-around` |
| Position      | `relative`, `absolute`, `fixed`, `sticky`                                |
| Z-index       | `z-10`, `z-20`, `z-40`, `z-50`, `z-[100]`, `z-[110]`                   |
| Inset         | `inset-0`, `top-0`, `bottom-0`, `left-0`, `right-0`                     |
| Overflow      | `overflow-hidden`, `overflow-y-auto`, `overflow-x-auto`                  |

### Spacing

| Nhóm    | Class Đã Dùng                                                             |
|---------|---------------------------------------------------------------------------|
| Gap     | `gap-1`, `gap-2`, `gap-2.5`, `gap-3`, `gap-4`, `gap-5`, `gap-6`, `gap-10`, `gap-16` |
| Padding | `p-1`..`p-10`, `px-2`..`px-8`, `py-1`..`py-20`, `py-2.5`, `py-3.5`     |
| Margin  | `m-1`, `mx-auto`, `mb-1`..`mb-28`, `mt-1`..`mt-32`, `ml-auto`           |
| Space   | `space-y-1`, `space-y-1.5`, `space-y-10`, `space-y-36`                  |

### Typography

| Nhóm       | Class Đã Dùng                                              |
|------------|------------------------------------------------------------|
| Size       | `text-xs`..`text-7xl`, `text-[10px]`, `text-[11px]`      |
| Weight     | `font-light`..`font-black`                                |
| Style      | `italic`, `not-italic`, `uppercase`, `underline`          |
| Align      | `text-center`, `text-right`, `text-justify`               |
| Spacing    | `tracking-tight`..`tracking-[0.4em]`                     |
| Leading    | `leading-none`, `leading-tight`, `leading-relaxed`, `leading-7` |
| Truncate   | `truncate`, `line-clamp-2`                                |

### Visual Effects

| Nhóm        | Class Đã Dùng                                               |
|-------------|-------------------------------------------------------------|
| Shadow      | `shadow-sm`..`shadow-2xl`, `shadow-inner`, `shadow-[...]`  |
| Ring        | `ring-2`, `ring-white`, `ring-admin-primary-*`             |
| Border R    | `rounded-sm`..`rounded-full`, `rounded-r-xl`, `rounded-2xl`|
| Blur        | `blur-sm`, `blur-none`, `backdrop-blur-sm`                 |
| Opacity     | `opacity-0`..`opacity-100`, `hover:opacity-*`              |

### Interaction

| Nhóm       | Class Đã Dùng                                                    |
|------------|------------------------------------------------------------------|
| Hover      | `hover:bg-*`, `hover:text-*`, `hover:scale-*`, `hover:shadow-*` |
| Active     | `active:scale-95`, `active:opacity-90`, `active:bg-*`           |
| Focus      | `focus:outline-none`, `focus:ring-2`, `focus:ring-*`            |
| Disabled   | `disabled:opacity-50`, `disabled:opacity-40`                    |
| Group      | `group`, `group-hover:*`                                        |
| Transition | `transition`, `transition-all`, `duration-150`..`duration-700`  |
| Animation  | `animate-pulse`, `animate-bounce`, `animate-in`, `fade-in`, `zoom-in-95` |
| Transform  | `scale-95`..`scale-110`, `rotate-180`, `-translate-y-1/2`       |

---

## 📁 16. Danh Sách File Sử Dụng Tailwind CSS

```
src/
├── App.jsx
├── index.css                                          (khai báo @tailwind)
├── components/
│   ├── AuthRedirect.jsx
│   ├── contact/
│   │   ├── ContactHero.jsx
│   │   ├── GetInTouch.jsx
│   │   ├── InquiryDetails.jsx
│   │   ├── LocationMap.jsx
│   │   └── ServiceHours.jsx
│   ├── home/
│   │   ├── FoodStories.jsx
│   │   ├── FounderQuote.jsx
│   │   ├── GuestTestimonials.jsx
│   │   ├── HeroSection.jsx
│   │   ├── JoinUs.jsx
│   │   └── OurCommitment.jsx
│   ├── layout/
│   │   ├── FloatingChatButtons.jsx
│   │   ├── Footer/Footer.jsx
│   │   ├── Layout.jsx
│   │   └── Navbar/
│   │       ├── CartPanel.jsx
│   │       ├── InvoicePanel.jsx
│   │       ├── Navbar.jsx
│   │       ├── ResponsiveMenu.jsx
│   │       ├── ThemeSettingsModal.jsx
│   │       └── hover/
│   │           ├── CartDropdown.jsx
│   │           └── NotificationDropdown.jsx
│   ├── order/
│   │   ├── CartItemRow.jsx
│   │   ├── DeliveryForm.jsx
│   │   ├── OrderConfirmationModal.jsx
│   │   ├── OrderSummaryCard.jsx
│   │   ├── PaymentMethodSelector.jsx
│   │   ├── PromoCodeInput.jsx
│   │   └── StepIndicator.jsx
│   ├── roles/
│   │   ├── Admin/
│   │   │   ├── Admin.jsx
│   │   │   ├── components/
│   │   │   │   ├── areas/         (6 chart components)
│   │   │   │   ├── layout/
│   │   │   │   │   ├── AdminBottomBar.jsx   ← admin-primary + admin-secondary
│   │   │   │   │   ├── Header.jsx           ← admin-primary + admin-secondary gradient
│   │   │   │   │   └── Sidebar.jsx          ← gradient active + w-64 fixed
│   │   │   │   └── tables/        (7 table management components)
│   │   ├── Receptionist/
│   │   │   ├── components/layout/Header.jsx  ← admin-primary (search) + animate-pulse
│   │   │   └── ...
│   │   └── Shipper/
│   │       ├── components/
│   │       │   ├── ShipperTopBar.jsx  ← receptionist-primary-*
│   │       │   └── ShipperBottomBar.jsx ← FAB: from-admin-primary to-receptionist-primary
│   └── shared/
│       └── MenuSlider.jsx
├── pages/
│   ├── CheckoutPage.jsx
│   ├── InvoicePage.jsx
│   ├── LoginPage.jsx              ← grid place-items-center, bg-gradient-to-br
│   ├── MenuPage.jsx               ← font-serif, orange-*, scroll-mt-24, selection:*
│   ├── RegisterPage.jsx
│   ├── ShoppingCart.jsx
│   ├── UserProfile.jsx
│   └── WalletTestPage.jsx
```

---

## 📌 17. Lưu Ý & Thực Hành Tốt

1. **Không dùng `dark:` prefix** — Dự án dùng ThemeContext (`isDark`) để điều kiện thủ công class string.
2. **Custom colors qua config** — `admin-primary`, `admin-secondary`, `receptionist-primary` được định nghĩa trong `tailwind.config.js`, không phải inline style.
3. **Inline `style={}` dùng bổ sung** — CartPanel dùng `style={{ background: P.card }}` cho một số màu ngoài Tailwind (hex màu hồng thương hiệu).
4. **Framer Motion + Tailwind kết hợp** — `<motion.div className="...">`dùng Tailwind class cho layout, Framer Motion xử lý animation phức tạp.
5. **Arbitrary values** — Dự án dùng `text-[10px]`, `w-[21px]`, `shadow-[...]`, `max-w-[1440px]`, `bg-[#1a1a1a]` cho các giá trị không chuẩn.
6. **Breakpoints chính:** Mobile-first, dùng `sm:` (640px), `md:` (768px), `lg:` (1024px).

---

> *File này được tổng hợp tự động từ toàn bộ source code trong `src/` — bao gồm 86+ file JSX/JS.*
