const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    const adminEmail = 'admin@elevare.com';
    const adminPassword = 'admin@elevare';
    const adminName = 'Elevare Admin';

    let user = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!user) {
        console.log(`Creating ${adminEmail}...`);
        const pwd = await bcrypt.hash(adminPassword, 10);
        user = await prisma.user.create({
            data: {
                email: adminEmail,
                password: pwd,
                name: adminName,
                isAdmin: true
            }
        });
        console.log(`Created admin account successfully! Email: ${adminEmail}, Password: ${adminPassword}`);
    } else {
        console.log(`Updating existing user ${adminEmail} to Admin and resetting password...`);
        const pwd = await bcrypt.hash(adminPassword, 10);
        await prisma.user.update({
            where: { id: user.id },
            data: { isAdmin: true, password: pwd, name: adminName }
        });
        console.log(`Updated successfully! Email: ${adminEmail}, Password: ${adminPassword}`);
    }
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
