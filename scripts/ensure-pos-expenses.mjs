import { PrismaClient } from "@prisma/client";
const prisma=new PrismaClient();
async function main(){
 if(process.env.VERCEL_ENV==="preview"){console.log("Skipping POS expense schema in Preview.");return;}
 const statements=[
  "CREATE TABLE IF NOT EXISTS \"Expense\" (\"id\" TEXT NOT NULL,\"title\" TEXT NOT NULL,\"category\" TEXT NOT NULL DEFAULT 'عام',\"amount\" INTEGER NOT NULL,\"paymentMethod\" TEXT NOT NULL DEFAULT 'CASH',\"notes\" TEXT,\"createdById\" TEXT NOT NULL,\"cashSessionId\" TEXT,\"createdAt\" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT \"Expense_pkey\" PRIMARY KEY (\"id\"),CONSTRAINT \"Expense_createdById_fkey\" FOREIGN KEY (\"createdById\") REFERENCES \"User\"(\"id\") ON DELETE RESTRICT ON UPDATE CASCADE,CONSTRAINT \"Expense_cashSessionId_fkey\" FOREIGN KEY (\"cashSessionId\") REFERENCES \"CashSession\"(\"id\") ON DELETE SET NULL ON UPDATE CASCADE)",
  "CREATE INDEX IF NOT EXISTS \"Expense_createdAt_idx\" ON \"Expense\"(\"createdAt\")",
  "CREATE INDEX IF NOT EXISTS \"Expense_cashSessionId_createdAt_idx\" ON \"Expense\"(\"cashSessionId\",\"createdAt\")"
 ];
 for(const statement of statements)await prisma.$executeRawUnsafe(statement);
 console.log("POS expense schema is ready.");
}
main().catch(error=>{console.error("POS expense schema setup failed:",error);process.exitCode=1;}).finally(async()=>{await prisma.$disconnect();});
