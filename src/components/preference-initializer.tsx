"use client";

import { useEffect } from "react";
import { AR_COPY } from "@/lib/ar-copy";

const translations: Record<string, string> = {
  "Togarya": "Togarya",
  "مهارتك تستحق التميز": "Your skills deserve excellence",
  "تجاري — مهارتك تستحق التميز": "Togarya — Your skills deserve excellence",
  "منصة تجاري للخدمات المستقلة": "Togarya Freelance Services Marketplace",
  "إنشاء حساب جديد": "Create a new account",
  "Sign in": "Log in",
  "تسجيل": "Log in",
  "سجّل دخولك للوصول إلى حسابك ومتابعة طلباتك.": "Log in to access your account and track your orders.",
  "Continue with Google": "Continue with Google",
  "Or with email": "Or continue with email",
  "ليس لديك حساب؟": "Don't have an account?",
  "لديك حساب بالفعل؟": "Already have an account?",
  "Back to home": "Back to home",
  "العودة إلى الرئيسية": "Back to home",
  "Name": "Name",
  "Enter your name": "Enter your name",
  "Account type": "Account type",
  "التسجيل كعميل باستخدام Google": "Sign up as a customer with Google",
  "التسجيل كمقدم خدمة باستخدام Google": "Sign up as a provider with Google",
  "Create account": "Create account",
  "حسابك قيد المراجعة": "Your account is under review",
  "شكرًا لانضمامك إلى تجاري كمقدم خدمة.": "Thank you for joining Togarya as a service provider.",
  "حسابك حاليًا في انتظار مراجعة وموافقة إدارة المنصة.": "Your account is awaiting review and approval by the platform team.",
  "سنتمكن من إتاحة لوحة مقدم الخدمة بعد الموافقة.": "Your provider dashboard will be available after approval.",
  "لا تحتاج إلى إنشاء حساب جديد. انتظر حتى تنتهي الإدارة من مراجعة حسابك.": "You do not need to create another account. Please wait for the team to review your account.",
  "لوحة التحكم": "Control center",
  "Home": "Home",
  "Settings": "Settings",
  "خدماتي": "My services",
  "لوحة الإدارة": "Admin center",
  "المدفوعات": "Payments",
  "القائمة الرئيسية": "Main menu",
  "فتح قائمة تجاري": "Open Togarya menu",
  "إغلاق القائمة": "Close menu",
  "التميز": "excellence",
  "مساحة تجمع أصحاب المهارات بالعملاء، وتساعدك تدير حسابك وطلباتك وخدماتك بسهولة وأمان.": "A place connecting skilled professionals with customers, helping you manage your account, orders, and services with ease.",
  "للمستقلين": "For freelancers",
  "اعرض مهارتك": "Showcase your skills",
  "جميع الحقوق محفوظة.": "All rights reserved.",
  "اكتشف الخدمات التي تناسبك": "Discover services that fit your needs",
  "اختَر الخدمة واطلبها من خلال تجاري، وتابع التنفيذ والتسليم بأمان من حسابك.": "Choose and order a service through Togarya, then securely track its progress and delivery from your account.",
  "خدمة متاحة": "available services",
  "لا توجد خدمات متاحة حاليًا": "No services are available right now",
  "نعمل على إضافة خدمات جديدة قريبًا.": "We are working on adding new services soon.",
  "لا توجد صورة للخدمة": "No service image",
  "Service provider": "Service provider",
  "الحالة:": "Status:",
  "المبلغ:": "Amount:",
  "الانتقال إلى الدفع": "Proceed to payment",
  "إلغاء الطلب": "Cancel order",
  "تأكيد استلام الشغل": "Confirm delivery",
  "بيانات تواصل العميل مخفية عنك. بعد تأكيد الدفع يمكنك تنفيذ العمل وإرساله للإدارة لمراجعته وتسليمه للعميل.": "The customer's contact details are hidden. Once payment is confirmed, you can complete the work and submit it to the team for review and delivery.",
  "تم الدفع": "Paid",
  "قيد التنفيذ": "In progress",
  "Delivered": "Delivered",
  "تم اعتماد الدفع": "Payment approved",
  "تم رفض الدفع": "Payment rejected",
  "My account": "My account",
  "تابع حالة مشترياتك ومدفوعاتك من هنا.": "Track your purchases and payments here.",
  "تقدمك في تجاري": "Your Togarya progress",
  "طلبات مكتملة": "completed orders",
  "أماكن": "slots",
  "من 5": "of 5",
  "لسه مفيش طلبات": "No orders yet",
  "تصفح الخدمات": "Browse services",
  "اكتشف الخدمات": "Explore services",
  "Total": "Total",
  "تابع حالة مشترياتك والمدفوعات وتفاصيل كل طلب.": "Track your purchases, payments, and order details.",
  "مرحبًا بك في تجاري": "Welcome to Togarya",
  "مساحة مقدم الخدمة": "Provider workspace",
  "إرسال العمل للإدارة للمراجعة": "Submit work for admin review",
  "معتمدة": "Approved",
  "متوقفة": "Paused",
  "ملاحظة الإدارة:": "Admin note:",
  "فتح الملف": "Open file",
  "عنوان الخدمة": "Service title",
  "Service description": "Service description",
  "لن تظهر الخدمة للعملاء إلا بعد موافقة الإدارة.": "Your service will only be visible to customers after admin approval.",
  "يرجى الانتظار...": "Please wait...",
  "تم اختيار": "Selected",
  "مراجعة الحسابات الجديدة والموافقة عليها أو رفضها.": "Review new accounts and approve or reject them.",
  "مراجعة المدفوعات": "Review payments",
  "مراجعة إيصالات التحويل واعتماد المدفوعات.": "Review transfer receipts and approve payments.",
  "كل أدوات إدارة المنصة ومراجعة الحسابات والخدمات والطلبات والمدفوعات في مكان واحد.": "All platform tools for accounts, services, orders, and payments in one place.",
  "حفظ الإعدادات": "Save settings",
  "تم حفظ الإعدادات بنجاح.": "Settings saved successfully.",
  "النسبة الجديدة ستُطبق على الطلبات التي يتم إنشاؤها بعد الحفظ. الطلبات القديمة تحتفظ بعمولتها الأصلية.": "The new rate applies to orders created after saving. Existing orders keep their original fee.",
  "تحكم في تفضيلاتك": "Manage your preferences",
  "اللغة والمظهر": "Language and appearance",
  "إعدادات الحساب واللغة والمظهر في مكان واحد.": "Account, language, and appearance settings in one place.",
  "مدير المنصة": "Platform administrator",
  "مقدم خدمة": "Service provider",
  "Customer": "Customer",
  "اختَر تفضيلات العرض، وسيتم حفظها لهذا الحساب على هذا الجهاز.": "Choose your display preferences. They will be saved for this account on this device.",
  "فاتح": "Light",
  "داكن": "Dark",
  "يتغير اتجاه الصفحة والخط عند اختيار English. ترجمة جميع نصوص الصفحات والقوائم ما زالت قيد الاستكمال.": "The page direction and font change when English is selected. Full translation is being completed.",
  "المظهر يتطبق على الصفحات كلها، ويظل محفوظًا عند التنقل داخل الموقع.": "Your appearance preference is applied across pages and saved while you navigate.",
  "Sending payment proof is paused until the team adds the wallet number.": "Payment receipt submission is temporarily unavailable until the team adds the wallet number.",
  "Attach the transfer receipt": "Attach transfer receipt",
  "Upload a clear photo showing the amount, the transfer date and the reference number if there is one.": "Upload a clear image showing the amount, transfer date, and transaction number if available.",
  "Receipt image": "Receipt image",
  "Allowed formats: JPG, PNG or WEBP, up to 8 MB. The receipt is private and only the team sees it.": "Allowed formats: JPG, PNG, WEBP, up to 8 MB. The receipt is private and visible only to administrators.",
  "Cancel": "Cancel",
  "Send the order to the team": "Submit to admin",
  "Sending the photo does not confirm the payment. The team checks that the money actually arrived before accepting the order.": "Uploading the image does not approve payment. The team verifies receipt of the actual amount before accepting the order.",
  "بيانات الحساب المسجل حاليًا.": "Current account details.",
  "اسم صاحب المحفظة غير معروض.": "The wallet owner's name is hidden.",
  "تم إنشاء حسابك بنجاح. سجّل الدخول الآن.": "Your account was created successfully. Log in now.",
  "انضم إلى تجاري وابدأ رحلتك معنا.": "Join Togarya and start your journey with us.",
  "10 أحرف على الأقل": "At least 10 characters",
  "عميل - أريد شراء الخدمات": "Customer — I want to buy services",
  "مقدم خدمة - أريد عرض خدماتي": "Service provider — I want to offer services",
  "التسجيل كعميل": "Sign up as a customer",
  "التسجيل كمقدم خدمة": "Sign up as a service provider",
  "سجّل كعميل أو مقدم خدمة في خطوات بسيطة.": "Sign up as a customer or service provider in a few simple steps.",
  "ابدأ رحلتك الآن": "Start your journey",
  "لديك حساب؟ دخول": "Already have an account? Log in",
  "مرحبًا بك في": "Welcome to",
  "شعارنا": "Our promise",
  "اطلب بثقة": "Order with confidence",
  "ببساطة ووضوح": "Simple and clear",
  "ابدأ مع تجاري في 3 خطوات": "Get started with Togarya in 3 steps",
  "كل ما تحتاجه لإدارة تجربتك في مكان واحد.": "Everything you need to manage your experience in one place.",
  "أنشئ حسابك": "Create your account",
  "ابدأ بثقة": "Get started with confidence",
  "أنجز واستلم": "Complete and receive",
  "تابع التنفيذ حتى استلام الخدمة.": "Track progress until your service is delivered.",
  "التسجيل كعميل متاح فورًا، وحساب مقدم الخدمة يمر بمراجعة الإدارة.": "Customer accounts are available immediately. Provider accounts require admin approval.",
  "حساب العميل": "Customer account",
  "كل أدواتك لمتابعة الخدمات والطلبات في مكان واحد.": "Everything you need to manage services and orders in one place.",
  "اكتشف الخدمات المعتمدة وابحث عن الخدمة المناسبة لك.": "Explore approved services and find the right one for you.",
  "استكشف الخدمات": "Explore services",
  "عرض الطلبات": "View orders",
  "أهلاً بك في تجاري": "Welcome to Togarya",
  "أدر خدماتك وتابع طلبات العملاء ومراحل تنفيذها من لوحة واحدة.": "Manage your services and track customer orders and delivery from one management center.",
  "إضافة خدمة جديدة وتعديل خدماتك ومتابعة مراجعة الإدارة.": "Add new services, edit your listings, and track admin reviews.",
  "متابعة الطلبات الجديدة وحالة التنفيذ والتسليم.": "Track new orders, progress, and delivery.",
  "إدارة الخدمات": "Manage services",
  "اعرض مهارتك على العملاء بعد مراجعة الإدارة.": "Showcase your skills after admin review.",
  "متابعة الأداء": "Track performance",
  "لا توجد طلبات حتى الآن.": "There are no orders yet.",
  "بيانات التواصل مخفية — تسليم العمل يتم للإدارة.": "Contact details are hidden — submit completed work to the team.",
  "بدء التنفيذ": "Start work",
  "تسليم الخدمة": "Deliver service",
  "مسودة": "Draft",
  "Rejected": "Rejected",
  "الخدمات المضافة": "Listed services",
  "تعذر تجهيز رفع الملف.": "Could not prepare the file upload.",
  "فشل رفع الملف إلى التخزين.": "File upload to storage failed.",
  "يمكن رفع 8 ملفات كحد أقصى.": "You can upload up to 8 files.",
  "جاري رفع الملف": "Uploading file",
  "جاري إرسال الخدمة للمراجعة...": "Submitting service for review...",
  "تعذر إنشاء الخدمة.": "Could not create the service.",
  "تم إرسال الخدمة للمراجعة.": "Service submitted for review.",
  "إضافة خدمة جديدة": "Add a new service",
  "السعر (EG)": "Price (EG)",
  "صور وفيديوهات الخدمة": "Service photos and videos",
  "حتى 8 ملفات. الصور بحد أقصى 8 MB والفيديو 40 MB للملف. الصيغ: JPG وPNG وWEBP وMP4 وWEBM وMOV.": "Up to 8 files. Images: max 8 MB; videos: max 40 MB each. Formats: JPG, PNG, WEBP, MP4, WEBM, MOV.",
  "إرسال الخدمة للمراجعة": "Submit service for review",
  "سبب رفض الخدمة": "Service rejection reason",
  "تمت الموافقة على الخدمة.": "Service approved.",
  "راجع تفاصيل كل خدمة قبل نشرها للعملاء.": "Review each service before publishing it to customers.",
  "لا توجد خدمات قيد المراجعة": "No services are awaiting review",
  "ستظهر هنا الخدمات الجديدة التي يقدمها أصحاب الحسابات.": "New services submitted by account holders will appear here.",
  "مقدم الخدمة:": "Service provider:",
  "البريد:": "Email:",
  "السعر:": "Price:",
  "تاريخ الإضافة:": "Date added:",
  "اكتب سبب الرفض إذا كانت الخدمة غير مناسبة...": "Enter a reason if the service is not suitable...",
  "رفض الخدمة": "Reject service",
  "التحكم في النسبة التي تحصل عليها المنصة من الطلبات الجديدة": "Set the platform fee for new orders",
  "أدخل نسبة صحيحة من 0 إلى 100.": "Enter a valid rate from 0 to 100.",
  "النسبة الجديدة ستُطبق على الطلبات التي يتم إنشاؤها بعد الحفظ.": "The new rate applies to orders created after saving.",
  "الطلبات القديمة تحتفظ بعمولتها الأصلية.": "Existing orders keep their original fee.",
  "نسبة عمولة المنصة": "Platform fee rate",
  "نسبة العمولة (%)": "Fee rate (%)",
  "العودة للوحة الإدارة": "Back to admin dashboard",
  "إدارة الطلبات": "Manage orders",
  "متابعة جميع طلبات العملاء ومقدمي الخدمات": "Track all customer and provider orders",
  "إجمالي الطلبات": "Total orders",
  "في انتظار الدفع": "Awaiting payment",
  "مكتملة": "Completed",
  "لا توجد طلبات حتى الآن": "No orders yet",
  "ستظهر الطلبات هنا بمجرد قيام العملاء بإنشائها.": "Orders will appear here when customers place them.",
  "الخدمة": "Service",
  "بيانات العميل": "Customer details",
  "وسيلة التواصل:": "Contact method:",
  "غير محددة": "Not provided",
  "سعر الخدمة": "Service price",
  "العمولة": "Platform fee",
  "عدد عمليات الدفع": "Number of payments",
  "تاريخ الطلب:": "Order date:",
  "راجع الإيصال والمبلغ قبل اعتماد الدفع.": "Check the receipt and amount before approving payment.",
  "إجمالي المدفوعات": "Total payments",
  "قيد المراجعة": "Under review",
  "Accepted": "Approved",
  "العميل": "Customer",
  "وسيلة الدفع": "Payment method",
  "Amount": "Amount",
  "المطلوب": "Required",
  "تعذر إنشاء رابط الإيصال؛ تحقق من إعدادات التخزين.": "Could not create the receipt link. Check storage settings.",
  "ملاحظة أو سبب الرفض": "Note or reason for rejection",
  "تأكيد استلام المبلغ": "Confirm receipt of payment",
  "رفض الإيصال": "Reject receipt",
  "تاريخ الإرسال:": "Submitted:",
  "الحسابات الجديدة تنتظر موافقة الإدارة قبل استخدام لوحة مقدم الخدمة.": "New accounts require admin approval before accessing the provider dashboard.",
  "لا توجد حسابات جديدة قيد المراجعة.": "No new accounts are awaiting review.",
  "Phone:": "Phone:",
  "الموافقة على الحساب": "Approve account",
  "How to reach you (phone, WhatsApp or email)": "How can we contact you? (Phone, WhatsApp, or email)",
  "Enter your number or email": "Enter your phone number or email",
  "Order the service now": "Order this service",
  "Enter a valid contact before placing the order.": "Enter a valid contact method before placing the order.",
  "اكتملت الأماكن المتاحة لطلباتك. أكمل طلبًا جاريًا أولًا حتى يتوفر مكان جديد.": "You have reached your order limit. Complete an active order to free up a slot.",
  "No images attached": "No images attached",
  "All services": "All services",
  "Price details": "Price details",
  "عمولة المنصة": "Platform fee",
  "Total due": "Total due",
  "The last step to send your order": "The final step to submit your order",
  "Payment and transfer proof": "Payment and transfer receipt",
  "حوّل من أي بنك أو محفظة أو تطبيق تحويل يناسبك إلى محفظة تجاري الموضحة أدناه، ثم ارفع صورة إيصال التحويل. لن يبدأ تنفيذ الطلب إلا بعد مراجعة الإدارة والتأكد من وصول المبلغ كاملًا.": "Transfer from any bank, wallet, or transfer app to the Togarya wallet below, then upload your receipt. Work starts only after the team verifies the full amount.",
  "Amount to transfer": "Amount to transfer",
  "Togarya receiving wallet": "Togarya receiving wallet",
  "Transfer to this number from any transfer method you have": "Transfer to this number using any available transfer method",
  "The wallet owner name is not shown. Check the number and the amount before confirming the transfer.": "The wallet owner's name is hidden. Verify the number and amount before transferring.",
  "تم اختيار:": "Selected:",
  "العودة للطلبات": "Back to orders",
  "← حسابي": "← My account",
  "← لوحة مقدم الخدمة": "← Provider dashboard",
  "← العودة للوحة الإدارة": "← Back to admin dashboard",
  "Order details": "Order details",
  "في انتظار دفع العميل": "Awaiting customer payment",
  "مراجعة دفع الطلب": "Review payment for order",
  "تم تحديث حالة الطلب إلى": "Order status updated to",
  "سبب رفض الخدمة:": "Service rejection reason:",
  "تمت الموافقة": "Approved",
  "رفض": "Reject",
  "الانتظار": "Please wait",
  "مقدمو الخدمات": "Service providers",
  "مراجعة مقدمي الخدمات": "Review service providers",
  "أقسام الإدارة": "Admin sections",
  "مركز التحكم": "Control center",
  "لوحة إدارة تجاري": "Togarya admin dashboard",
  "تحكم الإدارة": "Admin controls",
  "مراجعة الخدمات": "Review services",
  "إدارة المدفوعات": "Manage payments",
  "وسيلة أخرى": "Other method",
  "تم قبول الدفع": "Payment approved",
  "مرفوض": "Rejected",
  "مطلوب تعديل": "Revision requested",
  "تم تسليم الخدمة": "Service delivered",
  "تم تأكيد الدفع": "Payment confirmed",
  "الدفع قيد المراجعة": "Payment under review",
  "تم إرسال إثبات الدفع. الطلب الآن قيد مراجعة الإدارة.": "Payment receipt submitted. Your order is now under admin review.",
  "تعذر تجهيز رابط الإيصال؛ تحقق من إعدادات التخزين.": "Could not create the receipt link. Check storage settings.",
  "تفاصيل الخدمة": "Service details",
  "Enter your email and password.": "Enter your email address and password.",
  "The email or password is incorrect.": "The email address or password is incorrect.",
  "This account is suspended. Contact the Togarya team.": "This account is suspended. Contact Togarya support.",
  "Something went wrong while signing in. Try again in a moment.": "A sign-in error occurred. Please try again shortly.",
  "Google sign-in needs its setup finished first.": "Google sign-in has not been configured yet.",
  "Could not sign in with Google. Try again.": "Could not sign in with Google. Please try again.",
  "Google sign-in was cancelled.": "Google sign-in was cancelled.",
  "راجع البيانات: الاسم من 2 إلى 70 حرفًا، وكلمة المرور من 10 إلى 72 حرفًا.": "Check your details: name must be 2–70 characters and password 10–72 characters.",
  "The account type is not valid.": "The selected account type is invalid.",
  "This email is already registered. Try signing in.": "This email is already registered. Try logging in.",
  "تعذر إنشاء الحساب حاليًا. حاول مرة أخرى.": "Your account could not be created right now. Please try again.",
  "تعذر إنشاء الحساب باستخدام Google. حاول مرة أخرى.": "Could not create your account with Google. Please try again.",
  "تم إلغاء التسجيل باستخدام Google.": "Google sign-up was cancelled.",
  "Order number": "Order number",
  "عدد الطلبات": "Number of orders",
  "مراجعة الحسابات": "Review accounts",
  "اعتماد الحسابات": "Approve accounts",
  "بيانات مقدم الخدمة": "Provider details",
  "سبب الرفض": "Rejection reason",
  "رفض الحساب": "Reject account",
  "لا يوجد مقدمو خدمات بانتظار المراجعة.": "No service providers are awaiting review.",
  "لا توجد خدمات": "No services",
  "تاريخ التسجيل:": "Registration date:",
  "رقم الخدمة:": "Service number:",
  "Amount due": "Amount due",
  "صورة الإيصال الخاصة": "Private receipt image",
  "أسباب الرفض": "Rejection reasons",
  "الملاحظات": "Notes",
  "تغيير حالة الطلب إلى": "Change order status to",
  "العميل:": "Customer:",
  "العودة للوحة مقدم الخدمة": "Back to provider dashboard",
  "طلبات العملاء": "Customer orders",
  "لا توجد خدمات مضافة حتى الآن.": "No services have been added yet.",
  "لم يتم تحديد وسيلة تواصل": "No contact method provided",
  "العودة إلى حسابي": "Back to my account",
  "إعدادات المنصة": "Platform settings",
  "لا توجد مدفوعات حتى الآن.": "No payments yet.",
  "The receiving wallet number is not set yet. We will not show an unverified number; please contact the team.": "The receiving wallet number is not configured. We will not display an unverified number; please contact the team.",
  "Upload a photo of the transfer receipt first.": "Please upload the transfer receipt first.",
  "تعذر تجهيز رفع الإيصال.": "Could not prepare the receipt upload.",
  "فشل رفع صورة الإيصال.": "Receipt image upload failed.",
  "Could not send the transfer proof.": "Could not submit the transfer receipt.",
  "Something unexpected went wrong.": "An unexpected error occurred.",
  "Sending the receipt...": "Submitting receipt...",
  "رقم الخدمة للإدارة:": "Service number (admin only):",
  "فتح صورة الإيصال الخاصة": "Open private receipt image",
  "العودة للخدمات": "Back to services",
  "الخدمات المنتظرة:": "Services awaiting review:",
  "سبب الرفض (مطلوب عند الرفض)": "Rejection reason (required when rejecting)",
  "الموافقة على الخدمة": "Approve service",
  "السوق": "Marketplace",
  "لغة الموقع": "Website language",
  "مظهر الموقع": "Appearance",
  "إعدادات الحساب": "Account settings",
  "Email": "Email address",
  "استعادة دخول الأدمن": "Admin access recovery",
  "هذه الصفحة مخصصة لإعادة تعيين كلمة مرور حساب الإدارة الأساسي فقط.": "This page is only for resetting the primary administrator account password.",
  "تم تحديث كلمة المرور. يمكنك تسجيل الدخول الآن.": "Password updated. You can now log in.",
  "مفتاح الأمان غير صحيح أو غير مضبوط.": "The security key is invalid or has not been configured.",
  "كلمة المرور يجب أن تكون 12 حرفًا على الأقل.": "The password must be at least 12 characters long.",
  "لم يتم العثور على حساب أدمن نشط بهذا البريد.": "No active administrator account was found for this email.",
  "حدث خطأ. حاول مرة أخرى لاحقًا.": "An error occurred. Please try again later.",
  "مفتاح الأمان": "Security key",
  "كلمة المرور الجديدة": "New password",
  "12 حرفًا على الأقل. استخدم كلمة مرور قوية وفريدة.": "At least 12 characters. Use a strong, unique password.",
  "تحديث كلمة المرور": "Update password",
  "الإعدادات السريعة": "Quick settings",
  "اللغة": "Language",
  "الخصوصية والأمان": "Privacy and security",
  "فتح الإعدادات السريعة": "Open quick settings",
  "إنشاء حساب": "Create account",
  "الطلبات": "Orders",
  "My orders": "My orders",
  "العربية": "Arabic",
  "للعملاء": "For customers",
  "Sign out": "Log out",
  "كل الخدمات": "All services",
  "بحث": "Search",
  "Search": "Search",
  "حفظ": "Save",
  "تفاصيل": "Details",
  "طلب": "Order",
  "السعر": "Price",
  "الحالة": "Status",
  "الوصف": "Description",
  "اسم الخدمة": "Service name",
  "تاريخ الطلب": "Order date",
  "لا توجد نتائج": "No results",
  "جاري التحميل...": "Loading...",

  "ابحث برقم الخدمة": "Search by service number",
  "اكتب رقم الخدمة للبحث": "Enter the service number to search",
  "بحث عن الخدمة": "Search service",
  "نتيجة بحث": "search results",
  "عرض كل الخدمات": "View all services",
  "لم يتم العثور على خدمة بهذا الرقم.": "No service was found with this number.",
  "تأكد من كتابة رقم الخدمة بشكل صحيح أو اعرض كل الخدمات.": "Check the service number or view all services.",
  "مراجعة الدفع": "Payment review",
  "مكتمل": "Completed",
  "Cancelled": "Cancelled",
  "غير متاح": "Unavailable",
  "لإنشاء طلب جديد يجب أن يتوفر مكان. أكمل طلبًا جاريًا ليتحرر مكان، وكل 5 طلبات مكتملة تزيد سعتك الدائمة 5 أماكن.": "You need an available slot to place a new order. Complete an active order to free a slot; every 5 completed orders permanently add 5 more slots.",
  "وسيلة تواصل العميل (للإدارة فقط)": "Customer contact method (admin only)",
  "ملخص المبلغ": "Payment summary",
  "آخر عملية دفع": "Latest payment",
  "جاري تنفيذ الطلب": "Order in progress",
  "قيد مراجعة الإدارة": "Pending admin review",
  "العودة للوحة التحكم": "Back to dashboard",
  "Password": "Password",
  "Enter your password": "Enter your password",
  "لا توجد خدمات قيد المراجعة.": "No services awaiting review.",
  "تم حفظ بيانات الحساب بنجاح.": "Account details saved successfully.",
  "راجع البيانات المدخلة وحاول مرة أخرى.": "Check the information and try again.",
  "تعديل بيانات الحساب": "Edit account details",
  "حدّث اسم العرض ووسيلة التواصل والنبذة والمهارات.": "Update your display name, contact method, bio, and skills.",
  "الاسم الظاهر": "Display name",
  "رقم الهاتف أو وسيلة التواصل": "Phone number or contact method",
  "نبذة عنك": "About you",
  "المهارات (افصل بينها بفاصلة)": "Skills (separate with commas)",
  "حفظ بيانات الحساب": "Save account details",
  "تم تغيير كلمة المرور بنجاح.": "Password changed successfully.",
  "تأكد من تطابق كلمتي المرور وأن الجديدة 10 أحرف على الأقل.": "Make sure both passwords match and the new one has at least 10 characters.",
  "كلمة المرور الحالية غير صحيحة.": "The current password is incorrect.",
  "Change password": "Change password",
  "استخدم كلمة مرور قوية لا تقل عن 10 أحرف.": "Use a strong password with at least 10 characters.",
  "كلمة المرور الحالية": "Current password",
  "تأكيد كلمة المرور": "Confirm password",
  "قيمة عمولة المنصة الثابتة": "Fixed platform fee",
  "قيمة العمولة (EG)": "Fee amount (EG)",
  "تحديد مبلغ ثابت تحصل عليه المنصة مع كل طلب جديد": "Set a fixed amount the platform receives with every new order.",
  "قيمة العمولة الجديدة ستُطبق على الطلبات التي يتم إنشاؤها بعد الحفظ. الطلبات القديمة تحتفظ بقيمتها الأصلية.": "The new fee applies to orders created after saving. Existing orders keep their original fee.",
  "أدخل مبلغًا صحيحًا من 0 إلى 100000 EG.": "Enter a valid amount from 0 to 100000 EG.",
  "عمولة المنصة الثابتة": "Fixed platform fee",


  "خدمات تناسب احتياجك. ومكان يبرز مهارتك.": "Services that fit your needs. A place where your skills stand out.",
  "أنجز شغلك مع الشخص المناسب — من غير دوشة البحث والتنسيق.": "Get the work done with the right professional — without the hassle of searching and coordinating.",
  "بدل ما تضيع وقتك في البحث والسؤال، اكتشف خدمات واضحة وتابع طلبك من مكان واحد. ولو بتقدم خدمة، اعرض شغلك وخلي العملاء يلاقوك.": "Spend less time searching. Discover clear service listings and track your order in one place. Offering a service? Showcase your work and help customers find you.",
  "اعثر على خدمتك أو اعرض مهارتك": "Find the service you need or showcase your skills",
  "وعد تجاري": "The Togarya promise",
  "خلّي مهارتك توصل للي محتاجها": "Put your skills in front of people who need them",
  "اختار بوضوح": "Choose with clarity",
  "وصل لعملاء": "Reach customers",
  "خطوات واضحة. متابعة أسهل.": "Clear steps. Easier tracking.",
  "من أول تسجيل لحد استلام الخدمة": "From sign-up to service delivery",
  "سواء بتشتري خدمة أو بتقدمها، هتلاقي خطواتك الأساسية قدامك.": "Whether you're buying or offering a service, your next steps are easy to follow.",
  "حدد أنت جاي تعمل إيه": "Choose what brings you here",
  "سجّل كعميل لو بتدور على خدمة، أو كمقدم خدمة لو عايز توصل مهارتك لعملاء جدد.": "Join as a customer looking for a service, or as a provider ready to reach new customers.",
  "اختار وابدأ من مكان واحد": "Choose and get started in one place",
  "استعرض الخدمات أو جهّز خدمتك، وتابع كل التفاصيل من حسابك.": "Browse services or prepare your listing, then manage the details from your account.",
  "تابع لحد ما تخلص": "Stay on top until it's done",
  "شوف حالة الطلب وخطوات التنفيذ والتسليم بدون ما تتوه بين المحادثات.": "Follow order status, progress, and delivery without losing track across conversations.",
  "ابدأ كعميل فورًا. أما حساب مقدم الخدمة فيُراجع قبل إتاحة عرض الخدمات.": "Start immediately as a customer. Provider accounts are reviewed before services can be listed.",


  "كمّل من حيث توقفت: تابع طلباتك ومدفوعاتك وخدماتك من حسابك.": "Pick up where you left off: track your orders, payments, and services from your account.",
  "حساب واحد يوصلك للخدمة اللي تحتاجها أو يفتح مهارتك لعملاء جدد.": "One account to find the service you need or put your skills in front of new customers.",


  "تابع مشترياتك ومدفوعاتك، واوصل للخدمة اللي تناسب احتياجك من حساب واحد.": "Track purchases and payments, and find the service that fits your needs — all from one account.",
  "دوّر على الخدمة باسمها أو نوعها، وقارن التفاصيل قبل ما تختار.": "Search by service name or category, then compare the details before choosing.",
  "اعرف كل طلب وصل لفين، وراجع تفاصيله ومدفوعاته في أي وقت.": "See where every order stands and review its details and payments anytime.",
  "راجع الحسابات والخدمات، وتابع الطلبات والمدفوعات، وخلي تشغيل المنصة واضح من لوحة واحدة.": "Review accounts and services, track orders and payments, and keep platform operations clear from one management center.",
  "حوّل مهارتك لخدمة واضحة، وتابع طلبات العملاء والتنفيذ والتسليم من مكان واحد.": "Turn your skills into a clear service offering, then manage customer orders, progress, and delivery in one place.",
  "جهّز عرضك، حدّث تفاصيله، وتابع قرار المراجعة أولًا بأول.": "Build your listing, update its details, and keep track of its review status.",
  "اعرف الطلبات الجديدة، ونظّم شغلك، وتابع كل مرحلة لحد التسليم.": "See new orders, organize your work, and track every stage through delivery.",
  "قدّم خدمتك بشكل احترافي، وبعد المراجعة تظهر للعملاء.": "Present your service professionally. Once reviewed, it can be discovered by customers.",
  "اكتب اسم الخدمة أو المجال اللي محتاجه — مثل تصميم أو مونتاج — وهتلاقي الخيارات المتاحة.": "Enter the service or field you need — such as design or video editing — to explore available options.",
  "اعثر على الخدمة": "Find a service",
  "كل طلباتك في مكان واحد: تابع التنفيذ، راجع الدفع، واعرف الخطوة الجاية.": "All your orders in one place: track progress, review payment, and see what's next.",
  "لسه ما طلبتش خدمة؟ ابدأ باكتشاف الخدمات المناسبة ليك.": "Haven't ordered a service yet? Explore options that fit your needs.",
  "غيّر اللغة وسيتم تطبيقها على واجهة الموقع وحفظ اختيارك.": "Change the language across the website interface and save your choice.",
  "الخط العربي": "Arabic font",
  "اختر من 15 خطًا، ويتغير الخط على صفحات الموقع كلها.": "Choose from 15 fonts applied throughout the website.",
  "معاينة: تجاري — مهارتك تستحق التميز": "Preview: Togarya — Your skills deserve excellence",
  "ألوان الموقع": "Website colors",
  "7 لوحات ألوان متناسقة، ويمكنك تغيير اللون الأساسي في أي وقت.": "7 coordinated color palettes. Change the accent color at any time.",
  "برتقالي": "Orange",
  "أخضر تجاري": "Khedmty green",
  "أزرق": "Blue",
  "أخضر": "Green",
  "بنفسجي": "Purple",
  "وردي": "Rose",
  "فيروزي": "Teal",
  "ذهبي": "Gold",
  "المظهر": "Appearance",
  "Alexandria": "Alexandria",
  "Cairo": "Cairo",
  "Tajawal": "Tajawal",
  "IBM Plex Sans Arabic": "IBM Plex Sans Arabic",
  "Noto Sans Arabic": "Noto Sans Arabic",
  "Noto Kufi Arabic": "Noto Kufi Arabic",
  "Almarai": "Almarai",
  "Readex Pro": "Readex Pro",
  "Changa": "Changa",
  "El Messiri": "El Messiri",
  "Amiri": "Amiri",
  "Mada": "Mada",
  "Harmattan": "Harmattan",
  "Reem Kufi": "Reem Kufi",
  "Baloo Bhaijaan 2": "Baloo Bhaijaan 2",
};

/**
 * Sentences that are put together from parts at render time.
 *
 * "Welcome, Ahmed" or "Store orders (3)" never exist as one string in the source,
 * so no dictionary of whole strings can hold them. They are translated by shape
 * instead: the pattern is matched and the Arabic sentence is rebuilt around the
 * same name or number.
 */
const PATTERNS: [RegExp, string][] = [
  [/^Welcome,\s*(.+)$/, "أهلاً، $1"],
  [/^Delete the chat (.+)$/, "حذف المحادثة $1"],
  [/^Products matching «(.+)»$/, "منتجات تطابق «$1»"],
  [/^Stores matching «(.+)»$/, "متاجر تطابق «$1»"],
  [/^Products matching «$/, "منتجات تطابق «"],
  [/^Stores matching «$/, "متاجر تطابق «"],
  [/^Store orders \((\d+)\)$/, "طلبات المتاجر ($1)"],
  [/^Awaiting review \((\d+)\)$/, "مستني المراجعة ($1)"],
  [/^Complaints \((\d+)\)$/, "الشكاوى ($1)"],
  [/^Results \((\d+)\)$/, "النتائج ($1)"],
  [/^Service order receipts \((\d+)\)$/, "إيصالات طلبات الخدمات ($1)"],
  [/^(\d+) in the last 7 days$/, "$1 في آخر 7 أيام"],
  [/^(\d+) paid or confirmed orders$/, "$1 طلبات مدفوعة أو مؤكدة"],
  [/^(\d+) accounts on the platform/, "$1 حساب على المنصة"],
  [/^(\d+) orders?, of which (\d+) (?:is|are) not paid yet$/, "$1 طلبات، منهم $2 لسه مش مدفوع"],
  [/^Platform commission ([\d,]+) EGP$/, "عمولة المنصة $1 جنيه"],
  [/^The default is ([\d,]+) EGP, kept as a reference for stores that ask\.$/, "الافتراضي $1 جنيه، محفوظ كمرجع للمتاجر اللي تسأل."],
  [/^Delivery set to ([\d,]+) EGP\.$/, "سعر التوصيل اتحدد بـ $1 جنيه."],
  [/^Subscription ends (\d{2}\/\d{2}\/\d{4} \d{2}:\d{2})$/, "الاشتراك ينتهي $1"],
  [/^(\d+) transfer receipts? waiting for review$/, "$1 إيصال تحويل مستني المراجعة"],
  [/^(\d+) stores? (?:is|are) waiting for approval$/, "$1 متجر مستني الموافقة"],
  [/^(\d+) identities? (?:is|are) waiting to be checked$/, "$1 هوية مستنية المراجعة"],
  [/^(\d+) complaints? (?:is|are) open$/, "$1 شكوى مفتوحة"],
  [/^Oldest waited (.+)\. Approving opens the store and sets the subscription end date\.$/, "أقدمهم مستني $1. الموافقة بتفتح المتجر وبتحدد نهاية الاشتراك."],
  [/^Oldest waited (.+)\. Check the details, then open the store\.$/, "أقدمهم مستني $1. راجع البيانات وبعدين افتح المتجر."],
  [/^Oldest waited (.+)\. Open both sides of the ID, then give the badge\.$/, "أقدمهم مستني $1. افتح وشي الهوية وبعدين ادي العلامة."],
  [/^Oldest waited (.+)\. Read it, then decide and write the note\.$/, "أقدمهم مستني $1. اقراها وبعدين قرر واكتب الملاحظة."],
  [/^([+-]?\d+) on yesterday$/, "$1 عن أمس"],
  [/^(\d+) suspended$/, "$1 موقوف"],
  [/^(\d+) receipts$/, "$1 إيصال"],
  [/^(\d+) identities waiting$/, "$1 هوية مستنية"],
  [/^(\d+) new in 7 days$/, "$1 جديد في 7 أيام"],
  [/^(\d+) active$/, "$1 شغال"],
  [/^(\d+) real orders and (\d+) from test stores$/, "$1 طلب حقيقي و$2 من متاجر تجريبية"],
  [/^(\d+) service orders in total$/, "$1 طلب خدمة إجمالًا"],
  [/^(\d+) from test stores$/, "$1 من متاجر تجريبية"],
  [/^(\d+) (?:orders?|طلبات) .*$/, "$1 طلبات"],
  [/^Service orders \((\d+)\)$/, "طلبات الخدمات ($1)"],
  [/^Step (\d+) of (\d+) · Paying the store subscription$/, "الخطوة $1 من $2 · دفع اشتراك المتجر"],
  [/^([\d,]+) EGP$/, "$1 جنيه"],
  [/^(\d+) months?$/, "$1 شهر"],
  [/^(\d+) products?$/, "$1 منتج"],
  [/^(\d+) stores?$/, "$1 متجر"],
  [/^(\d+) in cart$/, "$1 في السلة"],
  [/^(\d+) months?$/, "$1 شهر"],
  [/^Active stores · (\d+)$/, "متاجر شغالة · $1"],
  [/^Receipts awaiting a decision · (\d+)$/, "إيصالات مستنية قرار · $1"],
  [/^Admins \((\d+)\)$/, "المسؤولون ($1)"],
  [/^Last file: (\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}) · ([\d,]+) rows · ([\d.]+ KB)$/, "آخر ملف: $1 · $2 صف · $3"],
  [/^January (\d{4})$/, "يناير $1"],
  [/^February (\d{4})$/, "فبراير $1"],
  [/^March (\d{4})$/, "مارس $1"],
  [/^April (\d{4})$/, "أبريل $1"],
  [/^May (\d{4})$/, "مايو $1"],
  [/^June (\d{4})$/, "يونيو $1"],
  [/^July (\d{4})$/, "يوليو $1"],
  [/^August (\d{4})$/, "أغسطس $1"],
  [/^September (\d{4})$/, "سبتمبر $1"],
  [/^October (\d{4})$/, "أكتوبر $1"],
  [/^November (\d{4})$/, "نوفمبر $1"],
  [/^December (\d{4})$/, "ديسمبر $1"],
  [/^These numbers are read from the database every time the page opens; last read (.+)\.$/, "الأرقام دي بتتقرا من قاعدة البيانات كل مرة الصفحة تتفتح؛ آخر قراءة $1."],
  [/^(شهري|سنوي) · ([\d,]+) جنيه · (\d+) months$/, "$1 · $2 جنيه · $3 شهر"],
  [/^Monthly · ([\d,]+) EGP · (\d+) months$/, "شهري · $1 جنيه · $2 شهر"],
  [/^Yearly · ([\d,]+) EGP · (\d+) months$/, "سنوي · $1 جنيه · $2 شهر"],
  [/^(\d+) in the last 40$/, "$1 في آخر 40"],
  [/^Orders \((\d+)\)$/, "الطلبات ($1)"],
  [/^([\d.]+)% vs yesterday$/, "$1% عن أمس"],
  [/^Average ([\d,]+) EGP$/, "متوسط $1 جنيه"],
  [/^(\d+) suppliers registered$/, "$1 مورد مسجل"],
  [/^(.+) · every order here belongs to your store$/, "$1 · كل طلب هنا بتاع متجرك"],
  [/^(\d+) products available$/, "$1 منتج متاح"],
  [/^Tax \((\d+)%\)$/, "ضريبة ($1%)"],
  [/^(\d+) invoices$/, "$1 فاتورة"],
  [/^Transfer accepted \((.+)\)\. Complete these details and the store opens to customers right away\.$/, "التحويل اتعتمد ($1). كمّل البيانات دي والمتجر يفتح للعملاء على طول."],
  [/^Last (\d+) invoices$/, "آخر $1 فاتورة"],
  [/^The till belongs to a store, and (.+) does not have one\. Open your store and the till appears here with your own products\.$/, "الكاشير بيتبع متجر، و$1 معندوش متجر. افتح متجرك والكاشير يظهر هنا بمنتجاتك."],
  [/^(.+) · only this store's products and orders appear here$/, "$1 · منتجات وطلبات المتجر ده بس تظهر هنا"],
  [/^(\d+) online orders$/, "$1 طلب أونلاين"],
  [/^(\d+) orders$/, "$1 طلب"],
  [/^(\d+) pieces$/, "$1 قطعة"],
  [/^(\d+) products$/, "$1 منتج"],
  [/^(\d+) orders? (?:is|are) waiting for your delivery price$/, "$1 طلب مستني سعر التوصيل بتاعك"],
  [/^(\d+) orders? (?:is|are) waiting for payment$/, "$1 طلب مستني الدفع"],
  [/^(\d+) parcels? (?:is|are) back with you$/, "$1 طرد رجعلك"],
  [/^Oldest waited (.+)\. Nothing moves on it until you answer with a price\.$/, "أقدمهم مستني $1. مفيش حاجة بتتحرك عليه قبل ما ترد بسعر."],
  [/^Oldest waited (.+)\. Check the transfer, then confirm the order\.$/, "أقدمهم مستني $1. راجع التحويل وبعدين أكد الطلب."],
  [/^(.+) · what your store is doing today$/, "$1 · متجرك بيعمل إيه النهارده"],
];

function translateText(value: string) {
  // Whole strings only. Splicing short phrases into a longer English sentence is
  // what produced "إعدادات الحساب and the site language in one place.": a half
  // translated sentence reads worse than an English one. A sentence built from
  // parts is handled by shape, above, or gets its own entry.
  const trimmed = value.trim();
  if (!trimmed) return value;
  const exact = AR_COPY[trimmed];
  if (exact) return value.replace(trimmed, exact);
  for (const [pattern, replacement] of PATTERNS) {
    const match = trimmed.match(pattern);
    if (match) return value.replace(trimmed, replacement.replace(/\$(\d)/g, (_, index) => match[Number(index)] ?? ""));
  }
  return value;
}

type TextTranslationState = { original: string; rendered: string };
type AttributeTranslationState = { original: string; rendered: string };
const originalText = new WeakMap<Text, TextTranslationState>();
const originalAttributes = new WeakMap<Element, Map<string, AttributeTranslationState>>();

function translateDocument(locale: "ar" | "en") {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    if (node.parentElement?.closest("script,style,noscript,textarea,input,[contenteditable='true']")) continue;
    const current = node.nodeValue || "";
    let state = originalText.get(node);
    if (!state) {
      state = { original: current, rendered: current };
      originalText.set(node, state);
    } else if (current !== state.rendered) {
      // React changed this text node; treat the new value as the source language.
      state.original = current;
    }
    const nextValue = locale === "ar" ? translateText(state.original) : state.original;
    if (current !== nextValue) node.nodeValue = nextValue;
    state.rendered = nextValue;
  }

  document.querySelectorAll<HTMLElement>("[placeholder],[title],[aria-label],[data-label]").forEach((element) => {
    let saved = originalAttributes.get(element);
    if (!saved) {
      saved = new Map<string, AttributeTranslationState>();
      originalAttributes.set(element, saved);
    }
    for (const attr of ["placeholder", "title", "aria-label", "data-label"] as const) {
      if (!element.hasAttribute(attr)) continue;
      const current = element.getAttribute(attr) || "";
      let state = saved.get(attr);
      if (!state) {
        state = { original: current, rendered: current };
        saved.set(attr, state);
      } else if (current !== state.rendered) {
        state.original = current;
      }
      const nextValue = locale === "ar" ? translateText(state.original) : state.original;
      if (current !== nextValue) element.setAttribute(attr, nextValue);
      state.rendered = nextValue;
    }
  });
}

export function PreferenceInitializer({ userId }: { userId: string }) {
  useEffect(() => {
    let locale: "ar" | "en" = readLocaleCookie();
    const root = document.documentElement;
    try {
      const saved = JSON.parse(localStorage.getItem("khedmty-preferences-" + userId) || localStorage.getItem("khedmty-public-preferences") || "{}") as { locale?: string; theme?: string; palette?: string; font?: string };
      locale = saved.locale === "ar" ? "ar" : readLocaleCookie();
      root.dataset.theme = "light";
      root.dataset.palette = saved.palette || "brand";
      root.dataset.font = saved.font || "alexandria";
    } catch {}
    const apply = () => {
      root.lang = locale;
      root.dir = locale === "en" ? "ltr" : "rtl";
      root.dataset.locale = locale;
      translateDocument(locale);
    };
    const refresh = () => {
      try {
        const saved = JSON.parse(localStorage.getItem("khedmty-preferences-" + userId) || localStorage.getItem("khedmty-public-preferences") || "{}") as { locale?: string; theme?: string; palette?: string; font?: string };
        locale = saved.locale === "ar" ? "ar" : readLocaleCookie();
        root.dataset.theme = "light";
        root.dataset.palette = saved.palette || "brand";
        root.dataset.font = saved.font || "alexandria";
      } catch {}
      apply();
    };
    apply();
    let frame = 0;
    const observer = new MutationObserver(() => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        translateDocument(locale);
      });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener("khedmty-preferences-change", refresh);
    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("khedmty-preferences-change", refresh);
    };
  }, [userId]);
  return null;
}


/** The language cookie, so the server can render the right direction on the first byte. */
export const LOCALE_COOKIE = "tg-locale";

export function readLocaleCookie(): "ar" | "en" {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(/(?:^|; )tg-locale=(ar|en)/);
  return match && match[1] === "ar" ? "ar" : "en";
}

/**
 * Choose the site language.
 *
 * The choice is written to a cookie so the next page is served in that direction
 * before anything renders, and to local storage so the signed-in preference
 * survives; the change event is what makes the open page translate itself.
 */
export function setSiteLocale(locale: "ar" | "en") {
  document.cookie = `tg-locale=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  try {
    const key = "khedmty-public-preferences";
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    localStorage.setItem(key, JSON.stringify({ ...saved, locale }));
  } catch {}
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  document.documentElement.dataset.locale = locale;
  window.dispatchEvent(new Event("khedmty-preferences-change"));
}
