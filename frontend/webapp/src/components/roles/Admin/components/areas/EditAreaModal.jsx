import React, { useState, useEffect } from 'react';
import { X, Upload, Image as ImageIcon } from 'lucide-react';
import { toast } from '../../../../../utils/toast';

const EditAreaModal = ({ isOpen, onClose, onSave, area }) => {
    const [formData, setFormData] = useState({
        name: '',
        description: ''
    });
    const [uploadedImage, setUploadedImage] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);

    // Populate form when area changes
    useEffect(() => {
        if (area) {
            setFormData({
                name: area.name || '',
                description: area.description || ''
            });
            setUploadedImage(area.imageUrl || null);
            setSelectedFile(null);
        }
    }, [area]);

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            const reader = new FileReader();
            reader.onloadend = () => setUploadedImage(reader.result);
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            toast.warning('Vui lòng nhập tên khu vực');
            return;
        }

        const submitData = new FormData();
        submitData.append('name', formData.name.trim());
        submitData.append('description', formData.description || '');
        submitData.append('sortOrder', String(area?.sortOrder || 0));

        if (selectedFile) {
            submitData.append('image', selectedFile);
        }

        onSave(area.id, submitData);
    };

    const handleClose = () => {
        setFormData({ name: '', description: '' });
        setUploadedImage(null);
        setSelectedFile(null);
        onClose();
    };

    if (!isOpen || !area) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-8 relative max-h-[90vh] overflow-y-auto">
                {/* Close button */}
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                    <X className="w-5 h-5 text-gray-500" />
                </button>

                {/* Header */}
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">
                        Chỉnh sửa khu vực
                    </h2>
                    <p className="text-sm text-gray-500">
                        Cập nhật thông tin cho "{area.name}"
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Area name */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Tên khu vực *
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="Tầng 1, VIP, Sân thượng..."
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent"
                            required
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Mô tả
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Mô tả ngắn về khu vực..."
                            rows={3}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent resize-none"
                        />
                    </div>

                    {/* Image upload */}
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Hình ảnh
                        </label>
                        <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-emerald-500 transition-colors relative">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            {uploadedImage ? (
                                <div className="relative h-40 w-full">
                                    <img
                                        src={uploadedImage}
                                        alt="Preview"
                                        className="h-full w-full object-contain rounded-lg"
                                    />
                                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-lg">
                                        <p className="text-white text-sm font-semibold">Thay đổi ảnh</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-6">
                                    <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                                        <ImageIcon className="w-6 h-6 text-gray-400" />
                                    </div>
                                    <p className="text-sm text-gray-500 font-medium">Nhấn để tải lên ảnh</p>
                                    <p className="text-xs text-gray-400 mt-1">PNG, JPG (tối đa 5MB)</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-colors"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl font-semibold transition-all shadow-lg flex items-center justify-center gap-2"
                        >
                            <Upload className="w-5 h-5" />
                            Lưu thay đổi
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditAreaModal;
