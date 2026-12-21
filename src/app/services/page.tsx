import {redirect} from "next/navigation";
export const metadata={title:"الأقسام | تجاري",description:"تصفح أقسام ومتاجر تجاري."};
export default function LegacyServicesRedirect(){redirect("/search");}
