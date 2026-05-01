/**
 * update-author-newsdb.js
 * Cập nhật author_id cho tất cả documents trong collection news và sliders
 * của service_newsdb thành clerk_id được chỉ định.
 *
 * Cách dùng:
 *   node update-author-newsdb.js
 */

const { MongoClient } = require('mongodb');

const MONGO_URI = 'mongodb+srv://tranthikhanhngoc:KyYgPkobRTgkpO1p@cluster.fdkoqk9.mongodb.net/service_newsdb';
const AUTHOR_ID = 'user_39c4x3mLHU9OPF1CQ7nVMFsCY0n';

async function main() {
    const client = new MongoClient(MONGO_URI);

    try {
        await client.connect();
        console.log('✅ Kết nối MongoDB thành công!\n');

        const db = client.db('service_newsdb');

        // ── 1. Cập nhật collection: news ─────────────────────────────────
        const newsCollection = db.collection('news');
        const newsCount = await newsCollection.countDocuments();
        console.log(`📰 [news] Tìm thấy ${newsCount} documents`);

        const newsResult = await newsCollection.updateMany(
            {},
            { $set: { author_id: AUTHOR_ID } }
        );
        console.log(`  → Đã cập nhật: ${newsResult.modifiedCount}/${newsCount} documents\n`);

        // ── 2. Cập nhật collection: sliders ───────────────────────────────
        const slidersCollection = db.collection('sliders');
        const slidersCount = await slidersCollection.countDocuments();
        console.log(`🎞️  [sliders] Tìm thấy ${slidersCount} documents`);

        const slidersResult = await slidersCollection.updateMany(
            {},
            { $set: { author_id: AUTHOR_ID } }
        );
        console.log(`  → Đã cập nhật: ${slidersResult.modifiedCount}/${slidersCount} documents\n`);

        console.log('🎉 Hoàn tất! author_id đã được set thành:');
        console.log(`   ${AUTHOR_ID}`);

    } catch (err) {
        console.error('❌ Lỗi:', err.message);
    } finally {
        await client.close();
    }
}

main();
