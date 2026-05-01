package com.example.menu_service.entity;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.List;

@Document(collection = "menu_items")
public class MenuItem {
    
    @Id
    private String id;
    private String name;
    private String price;
    private String description;
    private String category;
    private String image;
    private List<String> weatherSuitable; // ["Nóng", "Lạnh", "Mưa", "Mát mẻ", "Mọi thời tiết"]

    // 1. Constructor rỗng (Bắt buộc cho MongoDB)
    public MenuItem() {
    }

    // 2. Constructor đầy đủ (Dùng cho DataSeeder)
    public MenuItem(String id, String name, String price, String description, String category, String image, List<String> weatherSuitable) {
        this.id = id;
        this.name = name;
        this.price = price;
        this.description = description;
        this.category = category;
        this.image = image;
        this.weatherSuitable = weatherSuitable;
    }

    // 3. Getters và Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPrice() { return price; }
    public void setPrice(String price) { this.price = price; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }


    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    public List<String> getWeatherSuitable() { return weatherSuitable; }
    public void setWeatherSuitable(List<String> weatherSuitable) { this.weatherSuitable = weatherSuitable; }
}