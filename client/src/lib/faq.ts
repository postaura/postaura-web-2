// بيانات الأسئلة الشائعة — مصدر موحّد لصفحة FAQ وقسم الهبوط وبيانات FAQPage المنظّمة (AEO).
// صياغة الإجابات مباشرة وقابلة للاقتباس من نماذج الذكاء الاصطناعي ومحركات الإجابة.

export interface FaqItem {
  q: string;
  a: string;
}

export const FAQS_AR: FaqItem[] = [
  {
    q: "ما هي منصة Postaura؟",
    a: "Postaura منصة ذكاء اصطناعي متخصصة في توليد المحتوى التسويقي والإعلاني. تحوّل فكرة بسيطة مكتوبة بالعربية إلى تصاميم ومنشورات وإعلانات احترافية جاهزة للنشر على إنستقرام وتيك توك وسناب شات وتويتر (X) ولينكدإن وغيرها، خلال ثوانٍ ودون الحاجة إلى خبرة في التصميم.",
  },
  {
    q: "كيف تعمل المنصة؟",
    a: "تعمل في ثلاث خطوات: أولاً تُعدّ ملف نشاطك التجاري مرة واحدة (الاسم، النوع، الألوان، الشعار)؛ ثانياً تختار العقل الإبداعي ونوع المحتوى والمنصة المستهدفة؛ ثالثاً تكتب فكرتك وتولّد Postaura التصميم النهائي فوراً جاهزاً للتحميل والنشر.",
  },
  {
    q: "لمن صُممت منصة Postaura؟",
    a: "صُممت لأصحاب الأنشطة التجارية ومقدمي الخدمات وبائعي المنتجات والمتاجر الإلكترونية، إضافةً إلى المصممين المستقلين ووكالات التسويق التي تدير عدة علامات تجارية وتحتاج إنتاج محتوى بصري بسرعة وبجودة عالية.",
  },
  {
    q: "ما المشكلة التي تحلها Postaura؟",
    a: "ينتج المحتوى التسويقي عادةً تكلفةً عالية ووقتاً طويلاً وخبرةً في التصميم. تحلّ Postaura ذلك بإتاحة توليد تصاميم احترافية باللغة العربية في ثوانٍ، فيوفّر تكاليف المصممين ويسرّع وتيرة النشر مع الحفاظ على هوية العلامة التجارية.",
  },
  {
    q: "هل أحتاج خبرة في التصميم أو الذكاء الاصطناعي؟",
    a: "لا. الواجهة عربية بالكامل وبسيطة، وكل ما تحتاجه هو كتابة فكرتك واختيار العقل والمنصة. تتكفّل Postaura بالباقي بما في ذلك التكوين البصري والألوان والنصوص.",
  },
  {
    q: "ما العقول الإبداعية المتاحة؟",
    a: "تتوفّر عقول متعددة منها العقل الإبداعي العاطفي المفاهيمي، والعقل الإعلاني البصري، وعقل بلا حدود للتحولات الفيزيائية، والعقل المفاهيمي على مستوى الإعلانات العالمية. كل عقل مصمم بفلسفة بصرية مختلفة لتناسب رسالتك.",
  },
  {
    q: "ما المنصات وأنواع المحتوى المدعومة؟",
    a: "تدعم Postaura إنستقرام (بوست، ستوري، ريلز) وتيك توك وسناب شات وتويتر (X) وفيسبوك ولينكدإن، مع أنواع محتوى متنوعة كاللقطة الواحدة والكاروسيل والعرض السعري وشهادة العميل وقبل/بعد والسؤال والجواب.",
  },
  {
    q: "هل توجد تجربة مجانية؟",
    a: "نعم. يمكن لأي مستخدم البدء مجاناً بخمسة تصاميم تحمل علامة مائية ودون الحاجة إلى بطاقة ائتمان، لتجربة المنصة قبل الاشتراك.",
  },
  {
    q: "كم تكلفة الاشتراك؟",
    a: "تتوفّر باقات شهرية وسنوية لأصحاب الأعمال تشمل حصة صور تتجدد تلقائياً وبلا علامة مائية، مع خصم على الاشتراك السنوي. كما يتوفّر مسار محفظة رصيد مرن للمصممين المستقلين والوكالات بسعر دولار واحد لكل تصميم، مع إمكانية شراء صور إضافية عند الحاجة.",
  },
  {
    q: "هل التصاميم خالية من العلامة المائية؟",
    a: "التصاميم في الباقات المدفوعة ومحفظة الرصيد خالية تماماً من العلامة المائية. أما التجربة المجانية فتحمل علامة مائية فقط.",
  },
  {
    q: "هل يمكنني استخدام التصاميم تجارياً؟",
    a: "نعم. التصاميم المولّدة في الباقات المدفوعة مخصصة للاستخدام التجاري لنشاطك التجاري أو لعملائك، ويمكن نشرها على جميع منصاتك التسويقية.",
  },
  {
    q: "ما معرض المجتمع؟",
    a: "معرض المجتمع مساحة عامة تعرض تصاميم اختار أصحابها نشرها للإلهام. يمكنك تصفح التصاميم ومعرفة وصفتها (العقل والنوع والنبرة والمنصة) وتجربة الوصفة نفسها على نشاطك بنقرة واحدة.",
  },
  {
    q: "ما الفرق بين Postaura وأدوات التصميم العامة مثل Canva؟",
    a: "أدوات التصميم العامة تتطلب منك تصميم كل عنصر يدوياً، بينما Postaura تولّد التصميم كاملاً من فكرة مكتوبة بالعربية: تختار العقل والمنصة وتكتب فكرتك، فتنتج المنصة التكوين البصري والألوان والنصوص الإعلانية تلقائياً مع الالتزام بهوية علامتك التجارية، دون خبرة تصميم.",
  },
  {
    q: "هل تدعم Postaura اللغة العربية بالكامل؟",
    a: "نعم. واجهة Postaura عربية بالكامل وتدعم الكتابة من اليمين إلى اليسار، وتولّد النصوص الإعلانية باللغة العربية بصياغة تسويقية سليمة، كما تتوفّر واجهة إنجليزية لمن يفضّلها.",
  },
  {
    q: "كم تستغرق Postaura لإنشاء تصميم واحد؟",
    a: "تولّد Postaura التصميم خلال ثوانٍ بعد كتابة الفكرة واختيار العقل والمنصة، فلا حاجة للانتظار أو لجولات مراجعة طويلة كما في التصميم اليدوي.",
  },
  {
    q: "كيف أبدأ استخدام Postaura؟",
    a: "ابدأ مجاناً دون بطاقة ائتمان: سجّل الدخول، أنشئ ملف نشاطك التجاري مرة واحدة، اختر العقل ونوع المحتوى والمنصة، اكتب فكرتك، ثم ولّد تصميمك الأول جاهزاً للتحميل والنشر.",
  },
];

export const FAQS_EN: FaqItem[] = [
  {
    q: "What is Postaura?",
    a: "Postaura is an AI platform specialized in generating marketing and advertising content. It turns a simple idea into professional, publish-ready designs, posts and ads for Instagram, TikTok, Snapchat, Twitter (X), LinkedIn and more — in seconds, with no design experience needed.",
  },
  {
    q: "How does the platform work?",
    a: "It works in three steps: first set up your business profile once (name, type, colors, logo); second pick the creative mind, content type and target platform; third write your idea and Postaura instantly generates the final design, ready to download and publish.",
  },
  {
    q: "Who is Postaura for?",
    a: "It is built for business owners, service providers, product sellers and online stores, as well as freelance designers and marketing agencies that manage multiple brands and need to produce high-quality visual content quickly.",
  },
  {
    q: "What problem does Postaura solve?",
    a: "Marketing content usually costs a lot of money, time and design expertise. Postaura solves this by generating professional designs in seconds, saving designer costs and accelerating publishing while preserving your brand identity.",
  },
  {
    q: "Do I need design or AI experience?",
    a: "No. The interface is simple, and all you need is to write your idea and choose the mind and platform. Postaura handles the rest, including visual composition, colors and text.",
  },
  {
    q: "What creative minds are available?",
    a: "Multiple minds are available, including the conceptual emotional ad mind, the visual Advertising Mind, the boundless mind for physical transformations, and the conceptual mind at a world-class advertising level. Each mind is designed with a different visual philosophy to fit your message.",
  },
  {
    q: "What platforms and content types are supported?",
    a: "Postaura supports Instagram (post, story, reels), TikTok, Snapchat, Twitter (X), Facebook and LinkedIn, with varied content types such as single snapshot, carousel, price offer, customer testimonial, before/after and Q&A.",
  },
  {
    q: "Is there a free trial?",
    a: "Yes. Any user can start for free with five watermarked designs and no credit card required, to try the platform before subscribing.",
  },
  {
    q: "How much does a subscription cost?",
    a: "Monthly and yearly business plans are available, including an automatically renewing image quota with no watermark and a discount on yearly plans. A flexible credit-wallet path is also available for freelancers and agencies at one dollar per design, with the option to buy extra images when needed.",
  },
  {
    q: "Are the designs watermark-free?",
    a: "Designs in paid plans and the credit wallet are completely watermark-free. Only the free trial carries a watermark.",
  },
  {
    q: "Can I use the designs commercially?",
    a: "Yes. Designs generated in paid plans are intended for commercial use for your business or your clients, and can be published across all your marketing platforms.",
  },
  {
    q: "What is the community gallery?",
    a: "The community gallery is a public space showcasing designs their owners chose to publish for inspiration. You can browse designs, see their recipe (mind, type, tone and platform) and try the same recipe on your business in one click.",
  },
  {
    q: "How is Postaura different from general design tools like Canva?",
    a: "General design tools require you to design every element manually, while Postaura generates the full design from a written idea: you pick a mind and platform and write your idea, and the platform produces the visual composition, colors and ad copy automatically while respecting your brand identity — with no design experience.",
  },
  {
    q: "Does Postaura fully support Arabic?",
    a: "Yes. Postaura's interface is fully Arabic with right-to-left support, and it generates ad copy in correct marketing Arabic. An English interface is also available for those who prefer it.",
  },
  {
    q: "How long does Postaura take to create one design?",
    a: "Postaura generates a design within seconds after you write the idea and choose the mind and platform — no waiting or long revision rounds like manual design.",
  },
  {
    q: "How do I get started with Postaura?",
    a: "Start for free with no credit card: sign in, create your business profile once, choose the mind, content type and platform, write your idea, then generate your first design ready to download and publish.",
  },
];

// مصدر افتراضي للتوافق الخلفي (العربية)
export const FAQS = FAQS_AR;

// إرجاع الأسئلة الشائعة حسب اللغة
export function getFaqs(lang: string): FaqItem[] {
  return lang === "en" ? FAQS_EN : FAQS_AR;
}
