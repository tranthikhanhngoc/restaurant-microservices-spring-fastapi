package com.example.menu_service.controller;

import com.example.menu_service.entity.MenuItem;
import com.example.menu_service.repository.MenuRepository;
import com.example.menu_service.service.MenuService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/menus")
// @CrossOrigin(allowedOriginPatterns = "*") 
public class MenuController {

    @Autowired
    private MenuService menuService;

    @Autowired
    private MenuRepository menuRepository;

    @GetMapping
    public ResponseEntity<List<MenuItem>> getAll(@RequestParam(required = false) String category) {
        if (category != null && !category.isEmpty() && !category.equals("TẤT CẢ")) {
            return ResponseEntity.ok(menuService.getItemsByCategory(category));
        }
        return ResponseEntity.ok(menuService.getAllItems());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MenuItem> getItemById(@PathVariable String id) {
        return menuService.getItemById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
    @PostMapping
    public ResponseEntity<MenuItem> create(@RequestBody MenuItem item) {
        return ResponseEntity.ok(menuService.addItem(item));
    }
    @PostMapping("/upload")
    public ResponseEntity<String> uploadImage(@RequestParam("file") MultipartFile file) {
        try {
            String imageUrl = menuService.uploadImage(file);
            return ResponseEntity.ok(imageUrl); // Trả về link ảnh (dạng text)
        } catch (IOException e) {
            return ResponseEntity.badRequest().body("Lỗi upload ảnh: " + e.getMessage());
        }
    }
    @PutMapping("/{id}")
    public ResponseEntity<MenuItem> update(@PathVariable String id, @RequestBody MenuItem itemDetails) {
        return menuService.getItemById(id).map(item -> {
            item.setName(itemDetails.getName());
            item.setPrice(itemDetails.getPrice());
            item.setDescription(itemDetails.getDescription());
            item.setCategory(itemDetails.getCategory());
            item.setImage(itemDetails.getImage());
            item.setWeatherSuitable(itemDetails.getWeatherSuitable());
            return ResponseEntity.ok(menuService.addItem(item));
        }).orElse(ResponseEntity.notFound().build());
    }
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable String id) {
        menuService.deleteItem(id);
        return ResponseEntity.ok().build();
    }
    @GetMapping("/search")
    public ResponseEntity<List<MenuItem>> search(@RequestParam String q) {
        return ResponseEntity.ok(menuRepository.findByNameContainingIgnoreCase(q));
    }
}