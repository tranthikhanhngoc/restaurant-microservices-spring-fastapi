/**
 * seed-sliders.js
 * Script import dữ liệu mẫu cho Slider vào hệ thống qua REST API.
 *
 * Cách dùng:
 *   node seed-sliders.js
 *
 * Yêu cầu: Node.js >= 18 (fetch built-in) hoặc cài node-fetch
 * API Base: http://localhost:8080
 */

const API_BASE = 'http://localhost:8080/api/news/sliders';
const AUTH_URL = 'http://localhost:8080/api/identity/auth/login';

// ── Tài khoản admin để lấy token ──────────────────────────────────────────────
const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'admin123',
};

// ── Dữ liệu slider mẫu ────────────────────────────────────────────────────────
const SLIDER_DATA = [
  {
    title: 'Tinh Hoa Ẩm Thực Việt',
    description:
      'Khám phá hành trình ẩm thực đặc sắc với những món khai vị được chế biến từ nguyên liệu tươi ngon nhất, mang đến trải nghiệm đầu bữa ăn hoàn hảo và đáng nhớ.',
    imageUrl:
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=80',
    redirectUrl: 'STARTERS',
    isActive: true,
    orderIndex: 0,
  },
  {
    title: 'Món Chính Đặc Biệt',
    description:
      'Thưởng thức sự kết hợp hoàn hảo giữa hương vị truyền thống và kỹ thuật nấu ăn hiện đại. Mỗi món chính là một tác phẩm nghệ thuật ẩm thực được bếp trưởng chắt lọc tinh tế.',
    imageUrl:
      'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=80',
    redirectUrl: 'MAIN COURSES',
    isActive: true,
    orderIndex: 1,
  },
  {
    title: 'Pizza Thủ Công Cao Cấp',
    description:
      'Những chiếc pizza được làm thủ công với đế bánh ủ men tự nhiên 48 giờ, sốt cà chua tươi và nguyên liệu nhập khẩu cao cấp từ Ý. Hương vị đích thực của Napoli ngay tại Việt Nam.',
    imageUrl:
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200&q=80',
    redirectUrl: 'PIZZAS',
    isActive: true,
    orderIndex: 2,
  },
  {
    title: 'Tráng Miệng Ngọt Ngào',
    description:
      'Kết thúc bữa ăn bằng những chiếc bánh ngọt quyến rũ được tạo ra bởi đội ngũ Pastry Chef tài năng. Từ Crème Brûlée đến Tiramisu, mỗi dessert là một niềm vui thuần khiết.',
    imageUrl:
      'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=1200&q=80',
    redirectUrl: 'DESSERTS',
    isActive: true,
    orderIndex: 3,
  },
  {
    title: 'Cocktail Nghệ Thuật',
    description:
      'Bộ sưu tập cocktail thủ công độc đáo được pha chế bởi các Mixologist chuyên nghiệp. Từ classic đến signature cocktail, mỗi ly đều kể một câu chuyện riêng qua hương vị đặc trưng.',
    imageUrl:
      'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=1200&q=80',
    redirectUrl: 'COCKTAILS',
    isActive: true,
    orderIndex: 4,
  },
];

// ── Helpers ────────────────────────────────────────────────────────────────────
async function getToken() {
  try {
    const res = await fetch(AUTH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ADMIN_CREDENTIALS),
    });
    const json = await res.json();
    // Thử lấy token từ các cấu trúc phổ biến
    const token =
      json?.result?.token ||
      json?.token ||
      json?.data?.token ||
      json?.accessToken ||
      null;
    if (token) {
      console.log('✅ Đăng nhập thành công, đã lấy token.');
    } else {
      console.warn('⚠️  Không tìm thấy token trong response. Tiếp tục không token...');
      console.warn('   Response:', JSON.stringify(json, null, 2));
    }
    return token;
  } catch (err) {
    console.warn('⚠️  Không thể đăng nhập:', err.message, '- Tiếp tục không token...');
    return null;
  }
}

async function createSlider(slideData, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(API_BASE, {
    method: 'POST',
    headers,
    body: JSON.stringify(slideData),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${JSON.stringify(json)}`);
  }
  return json?.result || json;
}

// ── Main ───────────────────────────────────────────────────────────────────────
async function main() {
  console.log('🚀 Bắt đầu import dữ liệu Slider...\n');

  // Lấy token (không bắt buộc nếu API public)
  const token = await getToken();

  let successCount = 0;
  let failCount = 0;

  for (const slide of SLIDER_DATA) {
    try {
      const payload = { ...slide, authorId: 'admin' };
      const created = await createSlider(payload, token);
      console.log(`  ✅ [${slide.orderIndex}] "${slide.title}" → id: ${created.id}`);
      successCount++;
    } catch (err) {
      console.error(`  ❌ [${slide.orderIndex}] "${slide.title}" thất bại: ${err.message}`);
      failCount++;
    }
  }

  console.log(`\n📊 Kết quả: ${successCount} thành công, ${failCount} thất bại`);
  if (successCount > 0) {
    console.log('🎉 Import hoàn tất! Truy cập http://localhost:5173/admin/slider để xem.\n');
  }
}

main().catch(console.error);
