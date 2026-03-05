const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    const admins = [
        { email: 'admin@gmail.com', name: 'Master Admin' },
        { email: 'shaheenur2005@gmail.com', name: 'Shaheenur Rahman' }
    ];

    for (const a of admins) {
        let user = await prisma.user.findUnique({ where: { email: a.email } });
        if (!user) {
            console.log(`Creating ${a.email}...`);
            const pwd = await bcrypt.hash('admin123', 10);
            user = await prisma.user.create({
                data: {
                    email: a.email,
                    password: pwd,
                    name: a.name,
                    isAdmin: true
                }
            });
            console.log(`Created! Password is 'admin123'`);
        } else {
            console.log(`Updating existing user ${a.email} to Admin...`);
            await prisma.user.update({
                where: { id: user.id },
                data: { isAdmin: true }
            });
            console.log(`Updated!`);
        }
    }
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
