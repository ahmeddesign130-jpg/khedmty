/**
 * The terms, in both languages, block by block.
 *
 * They are kept side by side rather than translated in the browser, because these
 * two versions will be read against each other the first time there is a dispute:
 * each block has one English text and one Arabic text that say the same thing, and
 * neither can drift from the other without someone seeing it here.
 */
export type Bilingual = { en: string; ar: string };
export type TermsBlock = { heading: Bilingual; paragraphs: Bilingual[] };

export const TERMS_TITLE: Bilingual = { en: "Terms and conditions", ar: "الشروط والأحكام" };

export const TERMS_INTRO: Bilingual = {
  en: "Written in plain language, so you know exactly what happens to your data.",
  ar: "مكتوبة بلغة واضحة، حتى تعرف بالضبط ما يحدث ببياناتك.",
};

export const TERMS_BACK: Bilingual = { en: "Back to store sign-up", ar: "الرجوع إلى تسجيل المتجر" };

export const TERMS_BLOCKS: TermsBlock[] = [
  {
    heading: { en: "1. What we collect", ar: "1. ما نجمعه" },
    paragraphs: [
      {
        en: "From the merchant and everyone who works in the store — managers and cashiers, not only the owner: the name, the mobile number, the email, the national ID photos (front and back), a selfie, and for the store itself the store name, the activity, the address, the logo and the governorates it delivers to.",
        ar: "من التاجر وكل من يعمل في المتجر — المديرين والكاشير، وليس المالك فقط: الاسم، ورقم الموبايل، والبريد الإلكتروني، وصور بطاقة الهوية (الوجه والظهر)، وصورة سيلفي، وللمتجر نفسه: اسم المتجر، والنشاط، والعنوان، والشعار، والمحافظات التي يوصل إليها.",
      },
      {
        en: "From the customer: the name, the mobile number, the email, the delivery address, and the order details.",
        ar: "من العميل: الاسم، ورقم الموبايل، والبريد الإلكتروني، وعنوان التوصيل، وتفاصيل الطلب.",
      },
      {
        en: "From the مندوب who carries orders inside a governorate, and the دليفري who hands the order to the customer: the name, the mobile number, the national ID photos (front and back), a selfie, and the payout method and number they choose to be paid on. No PIN, no one-time code, no password and no card number is ever asked for or stored.",
        ar: "من المندوب الذي يحمل الطلبات داخل المحافظة، والدليفري الذي يسلّم الطلب للعميل: الاسم، ورقم الموبايل، وصور بطاقة الهوية (الوجه والظهر)، وصورة سيلفي، ووسيلة الاستلام ورقمها الذي يختار أن يُدفع عليه. لا نطلب ولا نخزّن أبداً رقماً سرياً، ولا كوداً يُستخدم مرة واحدة، ولا كلمة مرور، ولا رقم بطاقة.",
      },
    ],
  },
  {
    heading: { en: "2. The identity documents", ar: "2. مستندات الهوية" },
    paragraphs: [
      {
        en: "The ID photos and the selfie are uploaded for review only. They do not appear on the store page, or to customers, or on any public page. Only the platform owner sees them, and every time one is opened the log records who opened it and when.",
        ar: "صور الهوية وصورة السيلفي تُرفع للمراجعة فقط. لا تظهر على صفحة المتجر، ولا للعملاء، ولا على أي صفحة عامة. مالك المنصة وحده هو من يراها، وكل مرة تُفتح فيها يسجّل السجل من فتحها ووقت فتحها.",
      },
      {
        en: "The selfie is checked by a person, not by a machine: an admin opens it beside the ID photo and records that he compared the two faces. That catches a borrowed name and a stolen document. It does not prove a document is genuine, and we do not claim it does.",
        ar: "صورة السيلفي يراجعها إنسان، لا آلة: يفتحها المسؤول بجانب صورة الهوية ويسجّل أنه قارن الوجهين. هذا يكشف اسماً مستعاراً ومستنداً مسروقاً. لكنه لا يثبت أن المستند أصلي، ولا ندّعي ذلك.",
      },
    ],
  },
  {
    heading: {
      en: "3. When these documents may be shown to someone else",
      ar: "3. متى يجوز عرض هذه المستندات على شخص آخر",
    },
    paragraphs: [
      {
        en: "If someone complains that a merchant, a member of store staff, a مندوب or a دليفري defrauded them, the team reads the complaint and the evidence. If the team upholds the complaint, it may decide to show the ID photos to the complainant inside the site only. That decision is not automatic, it needs explicit approval, and it is recorded: who approved, when, which complaint and which photos. The complainant views them inside the site and the open time is recorded, and never gets a public download link. The decision cannot be undone once someone has seen the photos, and we treat it that way.",
        ar: "إذا اشتكى أحد من أن تاجراً أو أحد العاملين في المتجر أو مندوباً أو دليفرياً قد نصب عليه، يقرأ الفريق الشكوى والأدلة. وإذا أيّد الفريق الشكوى، فقد يقرر عرض صور الهوية على مقدّم الشكوى داخل الموقع فقط. هذا القرار ليس تلقائياً، ويحتاج موافقة صريحة، ويُسجّل: من وافق، ومتى، وعلى أي شكوى، وأي صور. يراها مقدّم الشكوى داخل الموقع ويُسجّل وقت الفتح، ولا يحصل أبداً على رابط تحميل عام. القرار لا يمكن التراجع عنه بعد أن يرى أحد الصور، ونتعامل معه على هذا الأساس.",
      },
      {
        en: "Showing the photos and banning the account are two separate decisions on the same complaint. One does not imply the other.",
        ar: "عرض الصور وحظر الحساب قراران منفصلان على الشكوى نفسها. أحدهما لا يعني الآخر.",
      },
    ],
  },
  {
    heading: { en: "4. What the merchant agrees to", ar: "4. ما يوافق عليه التاجر" },
    paragraphs: [
      {
        en: "That the details are correct, that everyone he adds to the store will submit their own identity documents before working, that the merchant is responsible for the store, its products and the prices advertised, that the subscription is paid by transfer and reviewed by hand, and that the store does not appear to customers before the receipt is approved.",
        ar: "أن البيانات صحيحة، وأن كل من يضيفه إلى المتجر سيرفع مستندات هويته قبل أن يعمل، وأن التاجر مسؤول عن المتجر ومنتجاته والأسعار المعلنة، وأن الاشتراك يُدفع بتحويل ويُراجع يدوياً، وأن المتجر لا يظهر للعملاء قبل اعتماد الإيصال.",
      },
    ],
  },
  {
    heading: { en: "5. What the customer, the مندوب and the دليفري agree to", ar: "5. ما يوافق عليه العميل والمندوب والدليفري" },
    paragraphs: [
      {
        en: "That a complaint must be real and supported by evidence, that a false complaint can close the account, that their details are used only to make contact, carry the order and settle the complaint, and that the official store details are not an entitlement: the team decides.",
        ar: "أن الشكوى يجب أن تكون حقيقية ومدعومة بأدلة، وأن الشكوى الكاذبة قد تغلق الحساب، وأن بياناتهم تُستخدم فقط للتواصل وحمل الطلب وحل الشكوى، وأن بيانات المتجر الرسمية ليست حقاً مكتسباً: الفريق هو من يقرر.",
      },
    ],
  },
  {
    heading: { en: "6. Delivery and money records", ar: "6. سجلات التوصيل والفلوس" },
    paragraphs: [
      {
        en: "Every order records who collected the money, how much, who it is owed to and when it was settled, with the name of the person who recorded it and the time. This exists so that a disagreement between the customer, the store, the مندوب and the دليفري can be settled from the record rather than from memory. The delivery price is quoted by the store for that order, and the platform does not hold the money in a cash sale.",
        ar: "كل طلب يسجّل من قبض الفلوس، وبكم، ولمن تُستحق، ومتى تمت التسوية، مع اسم من سجّل ذلك ووقته. هذا موجود حتى يُحلّ أي خلاف بين العميل والمتجر والمندوب والدليفري من السجل لا من الذاكرة. سعر التوصيل يحدده المتجر لهذا الطلب، والمنصة لا تحتفظ بالفلوس في البيع النقدي.",
      },
    ],
  },
  {
    heading: { en: "7. Retention and deletion", ar: "7. الاحتفاظ والحذف" },
    paragraphs: [
      {
        en: "If the account or the store is deleted, the ID photos and the selfie go with them, unless a complaint or a ban is open: then they stay until that is closed, because they are the evidence it rests on. The log stays because it is a record, and it records actions, not your personal details.",
        ar: "إذا حُذف الحساب أو المتجر، تُحذف معهما صور الهوية وصورة السيلفي، إلا إذا كانت هناك شكوى أو حظر مفتوح: فتبقى حتى يُغلق، لأنها الدليل الذي يقوم عليه. السجل يبقى لأنه سجل، وهو يسجّل الأفعال لا بياناتك الشخصية.",
      },
    ],
  },
  {
    heading: { en: "8. A note", ar: "8. ملاحظة" },
    paragraphs: [
      {
        en: "This page is written in plain language and has not been reviewed by a lawyer. Before a merchant starts trading for real, someone legal needs to review it.",
        ar: "هذه الصفحة مكتوبة بلغة واضحة ولم يراجعها محامٍ. قبل أن يبدأ تاجر البيع فعلياً، يجب أن يراجعها شخص قانوني.",
      },
    ],
  },
];
