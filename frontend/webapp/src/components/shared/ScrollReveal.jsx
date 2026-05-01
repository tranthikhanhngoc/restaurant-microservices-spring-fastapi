/**
 * ScrollReveal – wrapper tái sử dụng tạo hiệu ứng xuất hiện khi scroll
 *
 * Variants được hỗ trợ:
 *  - "fadeUp"   (mặc định) : fade + trượt lên
 *  - "fadeDown" : fade + trượt xuống
 *  - "fadeLeft" : fade + trượt từ trái
 *  - "fadeRight": fade + trượt từ phải
 *  - "fadeIn"   : chỉ fade, không dịch chuyển
 *  - "scaleUp"  : scale từ nhỏ lên
 *
 * Props:
 *  - variant    : string   (mặc định "fadeUp")
 *  - delay      : số giây (mặc định 0)
 *  - duration   : số giây (mặc định 0.7)
 *  - distance   : số px   (mặc định 36)
 *  - once       : boolean  (mặc định true → chỉ chạy 1 lần)
 *  - className  : class thêm vào wrapper
 *  - as         : element type (mặc định "div")
 */

import React from 'react';
import { motion } from 'framer-motion';

const VARIANTS = {
    fadeUp:    (d) => ({ hidden: { opacity: 0, y:  d }, visible: { opacity: 1, y: 0 } }),
    fadeDown:  (d) => ({ hidden: { opacity: 0, y: -d }, visible: { opacity: 1, y: 0 } }),
    fadeLeft:  (d) => ({ hidden: { opacity: 0, x: -d }, visible: { opacity: 1, x: 0 } }),
    fadeRight: (d) => ({ hidden: { opacity: 0, x:  d }, visible: { opacity: 1, x: 0 } }),
    fadeIn:    ()  => ({ hidden: { opacity: 0          }, visible: { opacity: 1       } }),
    scaleUp:   ()  => ({ hidden: { opacity: 0, scale: 0.88 }, visible: { opacity: 1, scale: 1 } }),
};

const ScrollReveal = ({
    children,
    variant   = 'fadeUp',
    delay     = 0,
    duration  = 0.7,
    distance  = 36,
    once      = true,
    className = '',
    as        = 'div',
}) => {
    const build = VARIANTS[variant] ?? VARIANTS.fadeUp;
    const { hidden, visible } = build(distance);

    const MotionTag = motion[as] ?? motion.div;

    return (
        <MotionTag
            className={className}
            initial="hidden"
            whileInView="visible"
            viewport={{ once, amount: 0.12 }}
            variants={{ hidden, visible }}
            transition={{
                duration,
                delay,
                ease: [0.22, 1, 0.36, 1],   // custom ease – cảm giác "spring nhẹ"
            }}
        >
            {children}
        </MotionTag>
    );
};

export default ScrollReveal;
