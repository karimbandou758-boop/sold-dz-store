window.SOLD_DZ_SHEET_WEBHOOK = 'https://script.google.com/macros/s/AKfycbxrWCJ0gj47DKIkpkK7iXBNS13Z8H5tqXRCxWZN375ywSFyBi4qXaYBoHtMQuh-QNwMyg/exec';
window.STORE_CATALOG = {
  categories: [
    { id: 'all', label: 'جميع الموديلات' },
    { id: 'embroidered', label: 'المطرز وبوتيك الكلاسيك' },
    { id: 'jacquard', label: 'الجاكار المنقوش 3D' },
    { id: 'fleece', label: 'الشتوي المبطن بالفرو' },
    { id: 'hoodie', label: 'الهودي الكلاسيكي' }
  ],
  sizes: ['M', 'L', 'XL', 'XXL', 'XXXL'],
  sizeSpecs: [
    { size: 'M', weight: '55 - 68 كغ', height: '165 - 175 سم', chest: '52 سم', length: '68 سم', sleeve: '62 سم' },
    { size: 'L', weight: '69 - 80 كغ', height: '172 - 182 سم', chest: '55 سم', length: '71 سم', sleeve: '64 سم' },
    { size: 'XL', weight: '81 - 94 كغ', height: '176 - 188 سم', chest: '58 سم', length: '73 سم', sleeve: '66 سم' },
    { size: 'XXL', weight: '95 - 109 كغ', height: '180 - 195 سم', chest: '61 سم', length: '75 سم', sleeve: '68 سم' },
    { size: 'XXXL', weight: '110 - 125 كغ', height: '184 - 200 سم', chest: '64 سم', length: '77 سم', sleeve: '70 سم' }
  ],
  products: [
    {
      id: 'loro-crest',
      category: 'embroidered',
      name: 'سويت شيرت Loro Piana المطرز الكلاسيكي',
      subtitle: 'Signature Crest Embroidered Crewneck',
      badge: 'الأكثر مبيعاً',
      badgeType: 'gold',
      price: 1500,
      oldPrice: 2200,
      rating: 4.9,
      reviewsCount: 142,
      fabric: 'قطن مصري مشط ثقيل الوزن 340 GSM مع تطريز إيطالي كثيف',
      description:
        'تحفة أناقة هادئة (Quiet Luxury) بخامة قطنية متماسكة وناعمة على البشرة، يتوسطها شعار التاج الكلاسيكي وتوقيع Loro Piana مطرز بخيوط حريرية عالية الثبات لا تتأثر بالغسيل.',
      highlights: [
        'تطريز دقيق عالي الكثافة وليس طباعة',
        'قصة مريحة وأنيقة مناسبة للعمل والخرجات',
        'ياقة وأكمام مضلعة تحفظ الشكل بعد الغسيل'
      ],
      variants: [
        { id: 'black', name: 'أسود ملكي', hex: '#161616', image: 'assets/images/products/loro-black.jpg' },
        { id: 'white', name: 'أبيض ناصع', hex: '#F3F2EE', image: 'assets/images/products/loro-white.jpg' },
        { id: 'navy', name: 'أزرق كحلي', hex: '#1B2538', image: 'assets/images/products/loro-navy.jpg' },
        { id: 'grey', name: 'رمادي ميلانج', hex: '#8F9398', image: 'assets/images/products/loro-grey.jpg' }
      ]
    },
    {
      id: 'monogram-jacquard',
      category: 'jacquard',
      name: 'بلوفر الجاكار المنقوش ثلاثي الأبعاد',
      subtitle: '3D Embossed Monogram Knit Pullover',
      badge: 'فخامة ملموسة',
      badgeType: 'emerald',
      price: 1500,
      oldPrice: 2200,
      rating: 4.9,
      reviewsCount: 98,
      fabric: 'نسيج جاكار محاك بنقشة مونوغرام بارزة 3D عالية المرونة',
      description:
        'قطعة استثنائية بتفاصيل مونوغرام محفورة داخل النسيج نفسه بنفس درجة اللون، تمنحك إطلالة فخمة وملفتة للنظر بهدوء ورقي مثالي مع السراويل الكلاسيكية أو الدنيم.',
      highlights: [
        'نقشة بارزة مدمجة في القماش لا تبهت أبداً',
        'ملمس ناعم ودافئ مناسب لفصلي الخريف والشتاء',
        'مقاومة عالية للتجعد والانكماش'
      ],
      variants: [
        { id: 'navy', name: 'كحلي منقوش', hex: '#17233B', image: 'assets/images/products/jacquard-navy.jpg' },
        { id: 'beige', name: 'بيج رملي منقوش', hex: '#D6BF9E', image: 'assets/images/products/jacquard-beige.jpg' },
        { id: 'black', name: 'أسود فاحم منقوش', hex: '#141414', image: 'assets/images/products/jacquard-black.jpg' }
      ]
    },
    {
      id: 'fleece-winter',
      category: 'fleece',
      name: 'سويت شيرت شتوي مبطن بالفرو الدافئ',
      subtitle: 'Heavyweight Thermal Fleece-Lined',
      badge: 'مبطن بالفرو',
      badgeType: 'dark',
      price: 1500,
      oldPrice: 2200,
      rating: 4.8,
      reviewsCount: 116,
      fabric: 'قطن خارجي متين + بطانة فرو حرارية كثيفة من الداخل',
      description:
        'الحل المثالي لأيام البرد القارس بدون الحاجة لطبقات ملابس ثقيلة. مبطن بالكامل من الداخل بطبقة فرو ناعمة تحفظ حرارة الجسم وتمنحك راحة فائقة.',
      highlights: [
        'بطانة فرو سميكة وناعمة مضادة للوبر',
        'عزل حراري ممتاز لأجواء الشتاء والمناطق الباردة',
        'خامة خارجية انسيابية سهلة التنظيف'
      ],
      variants: [
        { id: 'navy', name: 'كحلي (بطانة كريمية)', hex: '#2B3654', image: 'assets/images/products/fleece-navy.jpg' },
        { id: 'brown', name: 'بني موكا (بطانة كريمية)', hex: '#5A4A42', image: 'assets/images/products/fleece-brown.jpg' },
        { id: 'teal', name: 'أخضر بترولي (بطانة داكنة)', hex: '#22505A', image: 'assets/images/products/fleece-teal.jpg' }
      ]
    },
    {
      id: 'royal-crown',
      category: 'embroidered',
      name: 'بلوفر التاج الذهبي المطرز',
      subtitle: 'Royal Gold Crest Boutique Edition',
      badge: 'إصدار محدود',
      badgeType: 'gold',
      price: 1500,
      oldPrice: 2200,
      rating: 5.0,
      reviewsCount: 64,
      fabric: 'قطن بوتيك فاخر بلمسة ناعمة وتطريز معدني ذهبي',
      description:
        'لمحبي البساطة الملكية، يأتي بلون كحلي ليلي عميق مع تطريز تاج ذهبي أنيق على الصدر. قطعة راقية تناسب السهرات والمناسبات الخاصة بأسلوب الأولد موني.',
      highlights: [
        'شعار تاج ذهبي مطرز بدقة متناهية',
        'لون كحلي عميق ثابت لا يتغير',
        'تفصيل بوتيك بمقاسات مضبوطة'
      ],
      variants: [
        { id: 'navy-gold', name: 'كحلي بتطريز ذهبي', hex: '#162032', image: 'assets/images/products/crown-navy.jpg' }
      ]
    },
    {
      id: 'essential-hoodie',
      category: 'hoodie',
      name: 'هودي إسينشال الشتوي بغطاء رأس',
      subtitle: 'Essential Heavy Cotton Hoodie',
      badge: 'الأناقة اليومية',
      badgeType: 'emerald',
      price: 1500,
      oldPrice: 2200,
      rating: 4.8,
      reviewsCount: 89,
      fabric: 'قطن شتوي ثقيل الوزن مع غطاء رأس مبطن وجيب أمامي',
      description:
        'هودي كاجوال فخم يجمع بين الدفء والشكل المتناسق. مزود بغطاء رأس مزدوج الطبقة مع رباط أسود أنيق وأطراف أكمام محكمة تمنحك مظهرًا عصريًا.',
      highlights: [
        'قماش سميك لا ينكمش ولا يترك وبراً',
        'جيب أمامي عميق بخياطة مزدوجة',
        'ألوان عصرية ثابتة وقوية'
      ],
      variants: [
        { id: 'white', name: 'أبيض ثلجي', hex: '#F2F2EF', image: 'assets/images/products/hoodie-white.jpg' },
        { id: 'grey', name: 'رمادي أنثراسيت', hex: '#5A5E63', image: 'assets/images/products/hoodie-grey.jpg' },
        { id: 'blue', name: 'أزرق ملكي', hex: '#0C35B5', image: 'assets/images/products/hoodie-blue.jpg' }
      ]
    },
    {
      id: 'emerald-minimal',
      category: 'embroidered',
      name: 'سويت شيرت بوتيك سادة — أخضر زمردي',
      subtitle: 'Minimalist Emerald Atelier Crewneck',
      badge: 'جديد الموسم',
      badgeType: 'emerald',
      price: 1500,
      oldPrice: 2200,
      rating: 4.9,
      reviewsCount: 53,
      fabric: 'قطن بريميوم ناعم 100% بلون زمردي ملكي',
      description:
        'قطعة أساسية لا غنى عنها في خزانة الرجل الأنيق. بدون أي شعارات وبدرجة أخضر زمردي ساحرة، تمنحك مرونة كاملة لتنسيقها مع المعاطف والجاكيتات أو لوحدها.',
      highlights: [
        'لون زمردي فخم نادر وفريد',
        'قطن ناعم ومريح للارتداء اليومي الطويل',
        'ياقة متماسكة وأساور أكمام محكمة'
      ],
      variants: [
        { id: 'emerald', name: 'أخضر زمردي', hex: '#1D543D', image: 'assets/images/products/boutique-green.jpg' }
      ]
    }
  ],
  wilayas: [
    { code: '01', name: 'أدرار', home: 800, desk: 600 },
    { code: '02', name: 'الشلف', home: 600, desk: 450 },
    { code: '03', name: 'الأغواط', home: 600, desk: 450 },
    { code: '04', name: 'أم البواقي', home: 600, desk: 450 },
    { code: '05', name: 'باتنة', home: 600, desk: 450 },
    { code: '06', name: 'بجاية', home: 600, desk: 450 },
    { code: '07', name: 'بسكرة', home: 600, desk: 450 },
    { code: '08', name: 'بشار', home: 800, desk: 600 },
    { code: '09', name: 'البليدة', home: 600, desk: 450 },
    { code: '10', name: 'البويرة', home: 600, desk: 450 },
    { code: '11', name: 'تمنراست', home: 800, desk: 600 },
    { code: '12', name: 'تبسة', home: 600, desk: 450 },
    { code: '13', name: 'تلمسان', home: 600, desk: 450 },
    { code: '14', name: 'تيارت', home: 600, desk: 450 },
    { code: '15', name: 'تيزي وزو', home: 600, desk: 450 },
    { code: '16', name: 'الجزائر العاصمة', home: 600, desk: 450 },
    { code: '17', name: 'الجلفة', home: 600, desk: 450 },
    { code: '18', name: 'جيجل', home: 600, desk: 450 },
    { code: '19', name: 'سطيف', home: 600, desk: 450 },
    { code: '20', name: 'سعيدة', home: 600, desk: 450 },
    { code: '21', name: 'سكيكدة', home: 600, desk: 450 },
    { code: '22', name: 'سيدي بلعباس', home: 600, desk: 450 },
    { code: '23', name: 'عنابة', home: 600, desk: 450 },
    { code: '24', name: 'قالمة', home: 600, desk: 450 },
    { code: '25', name: 'قسنطينة', home: 600, desk: 450 },
    { code: '26', name: 'المدية', home: 600, desk: 450 },
    { code: '27', name: 'مستغانم', home: 600, desk: 450 },
    { code: '28', name: 'المسيلة', home: 600, desk: 450 },
    { code: '29', name: 'معسكر', home: 600, desk: 450 },
    { code: '30', name: 'ورقلة', home: 800, desk: 600 },
    { code: '31', name: 'وهران', home: 600, desk: 450 },
    { code: '32', name: 'البيض', home: 800, desk: 600 },
    { code: '33', name: 'إليزي', home: 800, desk: 600 },
    { code: '34', name: 'برج بوعريريج', home: 600, desk: 450 },
    { code: '35', name: 'بومرداس', home: 600, desk: 450 },
    { code: '36', name: 'الطارف', home: 600, desk: 450 },
    { code: '37', name: 'تندوف', home: 800, desk: 600 },
    { code: '38', name: 'تيسمسيلت', home: 600, desk: 450 },
    { code: '39', name: 'الوادي', home: 800, desk: 600 },
    { code: '40', name: 'خنشلة', home: 600, desk: 450 },
    { code: '41', name: 'سوق أهراس', home: 600, desk: 450 },
    { code: '42', name: 'تيبازة', home: 600, desk: 450 },
    { code: '43', name: 'ميلة', home: 600, desk: 450 },
    { code: '44', name: 'عين الدفلى', home: 600, desk: 450 },
    { code: '45', name: 'النعامة', home: 800, desk: 600 },
    { code: '46', name: 'عين تموشنت', home: 600, desk: 450 },
    { code: '47', name: 'غرداية', home: 800, desk: 600 },
    { code: '48', name: 'غليزان', home: 600, desk: 450 },
    { code: '49', name: 'تيميمون', home: 800, desk: 600 },
    { code: '50', name: 'برج باجي مختار', home: 800, desk: 600 },
    { code: '51', name: 'أولاد جلال', home: 600, desk: 450 },
    { code: '52', name: 'بني عباس', home: 800, desk: 600 },
    { code: '53', name: 'عين صالح', home: 800, desk: 600 },
    { code: '54', name: 'عين قزام', home: 800, desk: 600 },
    { code: '55', name: 'تقرت', home: 800, desk: 600 },
    { code: '56', name: 'جانت', home: 800, desk: 600 },
    { code: '57', name: 'المغير', home: 800, desk: 600 },
    { code: '58', name: 'المنيعة', home: 800, desk: 600 }
  ],
  reviews: [
    {
      name: 'ياسين ب.',
      wilaya: 'الجزائر العاصمة',
      product: 'سويت شيرت Loro Piana المطرز (أسود)',
      text: 'والله غير كاليتي ما شاء الله، القماش ثقيل والتطريز متقن بزاف ماشي طبع. فتحت الكولي قدام الليفرور وقستو، جا قد قد في L.'
    },
    {
      name: 'أمين م.',
      wilaya: 'وهران',
      product: 'بلوفر الجاكار المنقوش (بيج رملي)',
      text: 'النقشة تاع الجاكار فخمة بزاف في الواقع خير من الصور! التوصيل وصلني في يومين لوهران والخدمة محترمة جداً.'
    },
    {
      name: 'سفيان ق.',
      wilaya: 'سطيف',
      product: 'سويت شيرت شتوي مبطن بالفرو (كحلي)',
      text: 'ديت 3 حبات مع التخفيض والتوصيل الباطل، المبطن بالفرو يدفي بزاف في برد سطيف بدون ما تحتاج جاكيت ثقيل فوقو.'
    },
    {
      name: 'رضوان ح.',
      wilaya: 'قسنطينة',
      product: 'هودي إسينشال (أزرق ملكي) + بلوفر التاج الذهبي',
      text: 'ثاني مرة نكوموندي من عندكم، الألوان ثابتة والخياطة نظيفة. يعطيكم الصحة على الاحترافية.'
    }
  ],
  faqs: [
    {
      q: 'هل يمكنني فتح الطرد ومعاينة القطعة قبل الدفع؟',
      a: 'نعم بالتأكيد! نضمن لك حق المعاينة والفحص الكامل للقطعة وجودة القماش والتطريز أمام الموزع قبل دفع أي مبلغ.'
    },
    {
      q: 'كم يستغرق التوصيل وإلى أي الولايات توصلون؟',
      a: 'نوفر توصيلاً سريعاً إلى جميع الولايات الـ 58 (للمنزل أو لمكتب التوصيل Stop Desk). تصل الطلبات خلال 24 ساعة في الوسط، و48 إلى 72 ساعة لبقية الولايات.'
    },
    {
      q: 'ماذا لو لم يناسبني المقاس عند الاستلام؟',
      a: 'نوفر لك دليل المقاسات الذكي بالوزن والطول لتحديد مقاسك بدقة، كما نضمن لك إمكانية الاستبدال السلس في حال احتجت مقاساً آخر.'
    },
    {
      q: 'هل القماش ينكمش أو يتغير لونه أو يظهر عليه الوبر مع الغسيل؟',
      a: 'جميع الموديلات مختارة بعناية من قطن وجاكار معالج ضد الانكماش والوبر، والتطريز منفذ بخيوط ثابتة عالية الجودة. ننصح بالغسيل بدرجة 30 مئوية.'
    },
    {
      q: 'كيف أستفيد من التخفيض والتوصيل المجاني؟',
      a: 'عند اختيار قطعتين تحصل تلقائياً على خصم 10% على المجموع، وعند اختيار 3 قطع فأكثر (من نفس الموديل أو مشكلة من السلة) تحصل على خصم 15% + توصيل مجاني 100%!'
    }
  ]
};
