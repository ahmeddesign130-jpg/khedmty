import {redirect} from "next/navigation";
import {getCurrentUser} from "@/lib/auth";
import {KhedmtyAssistant} from "@/components/khedmty-assistant";
export const metadata={title:"مساعد خِدمتي POS"};
export default async function AssistantPage(){const user=await getCurrentUser();if(!user)redirect("/login");return <KhedmtyAssistant/>;}
