package com.example.menu_service.config;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.example.menu_service.entity.MenuItem;
import com.example.menu_service.repository.MenuRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

//@Configuration
public class DataSeeder {

    @Value("${cloudinary.cloud-name}")
    private String cloudName;

    @Value("${cloudinary.api-key}")
    private String apiKey;

    @Value("${cloudinary.api-secret}")
    private String apiSecret;

    //@Bean
    CommandLineRunner initDatabase(MenuRepository repository) {
        return args -> {
            // 1. Xóa sạch dữ liệu cũ
            repository.deleteAll();
            System.out.println(">>> Đã xóa dữ liệu cũ. Bắt đầu tải ảnh từ Link và xử lý...");

            // 2. Kết nối Cloudinary
            Cloudinary cloudinary = new Cloudinary(ObjectUtils.asMap(
                "cloud_name", cloudName,
                "api_key", apiKey,
                "api_secret", apiSecret
            ));

            // 3. Danh sách dữ liệu (Đã cập nhật mô tả dài ~50 chữ)
            List<SeedData> rawData = new ArrayList<>();

            // --- KHAI VỊ ---
            rawData.add(new SeedData(
                "GỎI CUỐN TÔM THỊT", 
                "185.000", 
                "Sự kết hợp tinh tế giữa tôm thẻ tươi rói chắc thịt cùng thịt ba rọi béo ngậy, cuộn tròn trong lớp bánh tráng mỏng dai và rau sống hữu cơ thanh mát. Khi chấm cùng nước mắm chua ngọt hoặc tương đậu phộng đặc biệt, món ăn bùng nổ hương vị thanh khiết, đánh thức vị giác nhẹ nhàng.", 
                "KHAI VỊ", 
                "https://gocamthuc.acecookvietnam.vn/wp-content/uploads/2024/02/ACE_day5-31-1-1024x683.jpg"
            ));

            rawData.add(new SeedData(
                "BÁNH MÌ GAN NGỖNG", 
                "1.250.000", 
                "Một bản giao hương ẩm thực Á - Âu đầy táo bạo. Gan ngỗng Pháp béo ngậy được áp chảo vàng ruộm, tan chảy ngay đầu lưỡi, kết hợp hoàn hảo với độ giòn tan của bánh mì nướng nóng hổi. Điểm xuyết chút sốt giấm đen balsamic chua nhẹ tinh tế giúp cân bằng vị giác, tạo nên trải nghiệm xa hoa khó quên.", 
                "KHAI VỊ", 
                "https://thuongdinhyen.com/uploads/images/anh-san-pham/soup-vi-ca-bao-ngu-1-con.jpg"
            ));

            rawData.add(new SeedData(
                "SÚP BÀO NGƯ", 
                "2.100.000", 
                "Món súp thượng hạng được chế biến từ bào ngư Úc nguyên con quý hiếm, hầm chậm trong nhiều giờ cùng táo đỏ ngọt thanh và nấm đông cô thơm lừng. Nước súp sánh mịn, đậm đà dưỡng chất, mang lại dư vị ngọt ngào sâu lắng, không chỉ bổ dưỡng mà còn thể hiện đẳng cấp ẩm thực cung đình tinh tuý.", 
                "KHAI VỊ", 
                "https://thuongdinhyen.com/uploads/images/anh-san-pham/soup-bao-ngu1.jpg"
            ));

            // --- MÓN CHÍNH ---
            rawData.add(new SeedData(
                "PHỞ BÒ WAGYU", 
                "850.000", 
                "Nâng tầm món quốc hồn quốc tuý với những lát bò Wagyu A5 vân cẩm thạch trứ danh, mềm tan như bơ ngay khi chạm lưỡi. Nước dùng được ninh kỳ công suốt 24 giờ từ xương ống tủy, thảo mộc và quế hồi, tạo nên vị ngọt thanh tao nhưng sâu sắc, mang đến trải nghiệm phở truyền thống ở một đẳng cấp hoàn toàn khác biệt.", 
                "MÓN CHÍNH", 
                "https://genk.mediacdn.vn/139269124445442048/2023/8/4/photo-14-16911156505651205635439-1691126476451-16911264768331156071608.jpg"
            ));

            rawData.add(new SeedData(
                "CÁ HỒI NƯỚNG", 
                "590.000", 
                "Phi lê cá hồi Na Uy tươi sống được áp chảo kỹ thuật cao để lớp da giòn rụm mà thịt bên trong vẫn giữ độ ẩm mọng nước, hồng hào. Từng thớ thịt béo ngậy hòa quyện cùng sốt chanh dây chua thanh dịu nhẹ, tạo nên sự cân bằng hoàn hảo, mang lại cảm giác tươi mới và sảng khoái cho thực khách sành ăn.", 
                "MÓN CHÍNH", 
                "https://maisonmando.com/wp-content/uploads/2023/10/ca-hoi-lam-mon-gi-ngon-6.jpg"
            ));

            rawData.add(new SeedData(
                "SƯỜN CỪU NƯỚNG", 
                "1.450.000", 
                "Những dẻ sườn cừu New Zealand hảo hạng được tẩm ướp với lá hương thảo và gia vị Địa Trung Hải đặc trưng, nướng trên than hoa đượm lửa. Thịt được canh lửa chuẩn xác để đạt độ chín vừa tới, bên ngoài xém cạnh thơm lừng, bên trong mềm mọng nước, ngọt đậm đà mà hoàn toàn không vương chút mùi gây khó chịu.", 
                "MÓN CHÍNH", 
                "https://bizweb.dktcdn.net/100/317/602/products/suon-cuu-nuong.jpg?v=1599641083110"
            ));

            rawData.add(new SeedData(
                "TÔM HÙM SỐT BƠ", 
                "2.800.000", 
                "Tôm hùm bông Nha Trang được tuyển chọn kỹ lưỡng, thịt chắc, ngọt và trắng ngần. Món ăn trở nên thăng hoa khi kết hợp cùng sốt bơ Pháp thượng hạng nấu chảy với tỏi phi thơm lừng. Vị béo ngậy của bơ thấm đẫm vào từng thớ thịt tôm dai giòn tạo nên một kiệt tác ẩm thực biển khơi đầy quyến rũ và sang trọng.", 
                "MÓN CHÍNH", 
                "https://storage.googleapis.com/onelife-public/blog.onelife.vn/2023/09/e58fd251-1.png"
            ));

            // --- TRÁNG MIỆNG ---
            rawData.add(new SeedData(
                "CHÈ SEN LONG NHÃN", 
                "120.000", 
                "Món tráng miệng thanh tao mang đậm hồn Việt, kết hợp giữa hạt sen Huế bở tơi, bùi bùi lồng khéo léo bên trong cùi nhãn lồng Hưng Yên giòn sần sật. Nước chè nấu từ đường phèn tinh khiết, ngọt dịu nhẹ nhàng, thoang thoảng hương hoa nhài, giúp thực khách thư giãn và cân bằng vị giác hoàn hảo sau bữa tiệc thịnh soạn.", 
                "TRÁNG MIỆNG", 
                "https://img-global.cpcdn.com/steps/410c2ab567e3b9c9/400x400cq80/photo.jpg"
            ));

            rawData.add(new SeedData(
                "BÁNH FLAN CARAMEL", 
                "95.000", 
                "Kết cấu bánh mềm mịn, núng nính, tan ngay trong miệng với vị béo ngậy đặc trưng từ trứng gà tươi và sữa tươi tiệt trùng. Lớp sốt caramel màu hổ phách óng ánh phủ lên trên mang vị ngọt đắng nhẹ nhàng của cà phê cháy, tạo nên sự đối lập thú vị nhưng lại hòa quyện đến mê hoặc trong từng thìa bánh.", 
                "TRÁNG MIỆNG", 
                "https://pandafood.com.vn/wp-content/uploads/2024/09/banh-flan-phan-thiet-1.jpg"
            ));

            // --- COCKTAIL ---
            rawData.add(new SeedData(
                "CLASSIC MOJITO", 
                "280.000", 
                "Một ly cocktail kinh điển mang hơi thở mát lạnh của mùa hè nhiệt đới. Sự hòa quyện sảng khoái giữa rượu Rum trắng nồng nàn, nước cốt chanh tươi chua dịu và lá bạc hà đập dập thơm lừng. Thêm chút đường mía và soda sủi bọt lăn tăn, đây là lựa chọn hoàn hảo để đánh thức mọi giác quan và khởi đầu câu chuyện.", 
                "COCKTAIL", 
                "https://storage.googleapis.com/onelife-public/blog.onelife.vn/2021/10/cach-lam-mojito-classic-nhanh-de-475552072060.jpg"
            ));

            rawData.add(new SeedData(
                "OLD FASHIONED", 
                "380.000", 
                "Biểu tượng của sự lịch lãm và cổ điển vượt thời gian. Rượu Bourbon Whiskey ủ lâu năm được pha chế tỉ mỉ cùng đường nâu và vài giọt Angostura bitters nồng ấm. Hương thơm tinh dầu từ vỏ cam vàng cháy nhẹ nhàng lan tỏa, tạo nên một ly cocktail đậm đà, trầm lắng, dành riêng cho những quý ông muốn thưởng thức chậm rãi.", 
                "COCKTAIL", 
                "https://amthuchiendai.vn/wp-content/uploads/2022/11/Old-Fashioned-Garnished.jpg"
            ));


            // 4. Xử lý Upload và Transformation
            System.out.println(">>> Bắt đầu xử lý ảnh...");
            
            for (SeedData item : rawData) {
                String cloudUrl = "";
                try {
                    Map params = ObjectUtils.asMap(
                        "folder", "menu-restaurant-high-quality",
                        "transformation", new com.cloudinary.Transformation()
                                .width(1200).height(1200) 
                                .crop("fill")
                                .gravity("auto")
                                .quality("auto:best") 
                                .effect("sharpen:100")
                                .fetchFormat("auto")    
                    );

                    Map uploadResult = cloudinary.uploader().upload(item.sourceUrl, params);
                    cloudUrl = (String) uploadResult.get("secure_url");
                    System.out.println("✅ Đã xử lý xong (HQ): " + item.name);

                } catch (Exception e) {
                    System.err.println("❌ Lỗi tải ảnh món " + item.name + ": " + e.getMessage());
                    cloudUrl = "https://placehold.co/800x800?text=No+Image";
                }

                MenuItem menuItem = new MenuItem(
                    null, item.name, item.price, item.description, item.category, cloudUrl, null
                );
                repository.save(menuItem);
            }

            System.out.println(">>> 🎉 Nạp dữ liệu thành công! Hãy F5 lại trang web.");
        };
    }

    private static class SeedData {
        String name, price, description, category, sourceUrl;

        public SeedData(String name, String price, String description, String category, String sourceUrl) {
            this.name = name;
            this.price = price;
            this.description = description;
            this.category = category;
            this.sourceUrl = sourceUrl;
        }
    }
}