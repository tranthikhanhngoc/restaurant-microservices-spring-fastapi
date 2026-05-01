package com.example.news_service.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.example.news_service.dto.ApiResponse;
import com.example.news_service.dto.SliderRequest;
import com.example.news_service.dto.SliderResponse;
import com.example.news_service.service.SliderService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/news/sliders")
@RequiredArgsConstructor
public class SliderController {
    private final SliderService sliderService;

    @PostMapping
    public ApiResponse<SliderResponse> createSlider(@RequestBody SliderRequest request) {
        return ApiResponse.<SliderResponse>builder()
                .result(sliderService.createSlider(request))
                .build();
    }

    @GetMapping
    public ApiResponse<List<SliderResponse>> getAllSliders(
            @RequestParam(required = false) Boolean isActiveOnly) {
        return ApiResponse.<List<SliderResponse>>builder()
                .result(sliderService.getAllSliders(isActiveOnly))
                .build();
    }

    @GetMapping("/{id}")
    public ApiResponse<SliderResponse> getSlider(@PathVariable String id) {
        return ApiResponse.<SliderResponse>builder()
                .result(sliderService.getSlider(id))
                .build();
    }

    @PutMapping("/{id}")
    public ApiResponse<SliderResponse> updateSlider(
            @PathVariable String id, 
            @RequestBody SliderRequest request) {
        return ApiResponse.<SliderResponse>builder()
                .result(sliderService.updateSlider(id, request))
                .build();
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteSlider(@PathVariable String id) {
        sliderService.deleteSlider(id);
        return ApiResponse.<Void>builder()
                .message("Slider deleted successfully")
                .build();
    }
}
