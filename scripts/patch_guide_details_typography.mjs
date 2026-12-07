import fs from 'fs';
import path from 'path';

const filePath = path.resolve('src/pages/GuideDetails.tsx');
let content = fs.readFileSync(filePath, 'utf-8');

const oldClasses = 'className="prose prose-invert prose-p:font-barlow prose-p:text-gray-300 prose-p:text-lg prose-p:leading-relaxed prose-headings:font-alfa prose-headings:text-rg-orange prose-a:text-rg-orange max-w-none prose-img:rounded-md prose-img:border prose-img:border-white/10 mt-4 custom-wysiwyg-content';

const newClasses = 'className="prose prose-invert max-w-none prose-p:font-barlow prose-p:text-gray-200 prose-p:text-lg sm:prose-p:text-xl prose-p:leading-relaxed prose-headings:font-oswald prose-headings:font-bold prose-headings:uppercase prose-headings:tracking-wide prose-headings:text-white prose-h2:text-2xl sm:prose-h2:text-3xl prose-h2:border-b prose-h2:border-white/10 prose-h2:pb-3 prose-h3:text-xl sm:prose-h3:text-2xl prose-h3:text-[#ff4d00] prose-strong:text-white prose-strong:font-bold prose-img:rounded-md prose-img:border prose-img:border-white/10 mt-4 custom-wysiwyg-content';

if (content.includes(oldClasses)) {
  content = content.replaceAll(oldClasses, newClasses);
  fs.writeFileSync(filePath, content, 'utf-8');
  console.log('✅ GuideDetails.tsx atualizado com as novas classes de tipografia!');
} else {
  console.log('Target classes não encontradas exatamente, checando ocorrências...');
}
