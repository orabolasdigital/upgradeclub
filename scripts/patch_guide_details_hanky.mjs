import fs from 'fs';

const filePath = 'src/pages/GuideDetails.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const target = `  useEffect(() => {
    const handleScroll = () => {
       const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
       const progress = totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;
       setScrollProgress(Math.min(100, Math.max(0, progress)));
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);`;

const replacement = `  useEffect(() => {
    const handleScroll = () => {
       const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
       const progress = totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;
       setScrollProgress(Math.min(100, Math.max(0, progress)));
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Suporte interativo a busca e filtros rápidos da Tabela do Código Hanky
  useEffect(() => {
    if (!guide) return;
    const timer = setTimeout(() => {
      const searchInput = document.getElementById('hankySearchInput') as HTMLInputElement | null;
      const countBadge = document.getElementById('hankyMatchCount');
      const filterButtons = document.querySelectorAll('.hanky-filter-btn');
      const clearBtn = document.getElementById('hankyClearBtn');

      if (!searchInput) return;

      let currentCategory = 'all';

      const filterRows = () => {
        const term = searchInput.value.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").trim();
        const rows = document.querySelectorAll('.hanky-container tbody tr');
        let matches = 0;
        rows.forEach((row: any) => {
          const rowCat = row.getAttribute('data-cat') || 'all';
          const matchesCat = currentCategory === 'all' || rowCat.includes(currentCategory);
          const text = (row.textContent || '').toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "");
          const matchesTerm = !term || text.includes(term);

          if (matchesCat && matchesTerm) {
            row.style.display = '';
            matches++;
          } else {
            row.style.display = 'none';
          }
        });
        if (countBadge) {
          countBadge.textContent = \`\${matches} de 52 opções\`;
        }
      };

      (window as any).__filterHanky = (val: string) => {
        if (searchInput) searchInput.value = val;
        filterRows();
      };

      (window as any).__setHankyCategory = (cat: string) => {
        currentCategory = cat;
        filterButtons.forEach((btn: any) => {
          if (btn.getAttribute('data-cat') === cat) {
            btn.classList.add('bg-[#ff4d00]', 'text-black', 'border-[#ff4d00]');
            btn.classList.remove('bg-black/60', 'text-gray-300', 'border-white/20');
          } else {
            btn.classList.remove('bg-[#ff4d00]', 'text-black', 'border-[#ff4d00]');
            btn.classList.add('bg-black/60', 'text-gray-300', 'border-white/20');
          }
        });
        filterRows();
      };

      searchInput.addEventListener('input', filterRows);
      clearBtn?.addEventListener('click', () => {
        searchInput.value = '';
        (window as any).__setHankyCategory('all');
      });

      filterButtons.forEach((btn: any) => {
        btn.addEventListener('click', () => {
          const cat = btn.getAttribute('data-cat') || 'all';
          (window as any).__setHankyCategory(cat);
        });
      });
    }, 150);

    return () => clearTimeout(timer);
  }, [guide]);`;

// Normalize line breaks for matching
const normalizedContent = content.replace(/\r\n/g, '\n');
if (normalizedContent.includes(target)) {
  const updated = normalizedContent.replace(target, replacement);
  fs.writeFileSync(filePath, updated.replace(/\n/g, '\r\n'), 'utf8');
  console.log('Successfully patched GuideDetails.tsx!');
} else {
  console.error('Target not found in GuideDetails.tsx');
  process.exit(1);
}
