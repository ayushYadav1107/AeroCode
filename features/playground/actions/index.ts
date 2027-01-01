"use server"
import { currentUser } from "@/features/auth/actions";
import { db } from "@/lib/db"
import type { TemplateFolder } from "../types";
import { revalidatePath } from "next/cache";

// Server actions are public POST endpoints: anyone who knows a playground id can
// call them with it. Every query below must therefore filter by this id.
const requireUserId = async () => {
    const user = await currentUser();
    if (!user?.id) throw new Error("You must be signed in");
    return user.id;
};

// Toggle marked status for a problem
export const toggleStarMarked = async (playgroundId: string, isChecked: boolean) => {
    const userId = await requireUserId();

    try {
        if (isChecked) {
            await db.starMark.create({
                data: {
                    userId,
                    playgroundId,
                    isMarked: isChecked,
                },
            });
        } else {
            await db.starMark.delete({
                where: {
                    userId_playgroundId: {
                        userId,
                        playgroundId: playgroundId,

                    },
                },
            });
        }

        revalidatePath("/dashboard", "layout");
        return { success: true, isMarked: isChecked };
    } catch (error) {
        console.error("Error updating favorite:", error);
        throw new Error("Failed to update favorite");
    }
};

export const createPlayground = async (data: {
    title: string;
    template: "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR";
    description?: string;
}) => {
    const { template, title, description } = data;

    const userId = await requireUserId();
    try {
        const playground = await db.playground.create({
            data: {
                title: title,
                description: description,
                template: template,
                userId
            }
        })

        revalidatePath("/dashboard");

        return playground;
    } catch (error) {
        console.log(error)
    }
}

export const createPlaygroundFromRepo = async (data: {
    title: string;
    description?: string;
    templateData: TemplateFolder;
}) => {
    const userId = await requireUserId();

    try {
        const playground = await db.playground.create({
            data: {
                title: data.title,
                description: data.description,
                template: "REACT",
                userId,
                templateFiles: {
                    create: [{ content: JSON.stringify(data.templateData) }],
                },
            },
        });

        revalidatePath("/dashboard");
        return playground;
    } catch (error) {
        console.error("createPlaygroundFromRepo error:", error);
        throw new Error("Could not save the imported repository");
    }
};

export const getAllPlaygroundForUser = async () => {
    const userId = await requireUserId();
    try {
        const playground = await db.playground.findMany({
            where: {
                userId
            },
            orderBy: {
                updatedAt: "desc"
            },
            include: {
                user: true,
                Starmark: {
                    where: {
                        userId
                    },
                    select: {
                        isMarked: true
                    }
                }
            }
        })

        return playground;
    } catch (error) {
        console.log(error)
    }
}

export const getPlaygroundById = async (id: string) => {
    const userId = await requireUserId();
    try {
        const playground = await db.playground.findUnique({
            where: { id, userId },
            select: {
                title: true,
                description: true,
                templateFiles: {
                    select: {
                        content: true
                    }
                }
            }
        })
        return playground;
    } catch (error) {
        console.log(error)
    }
}

// The actions below throw on failure so the caller can never report a lost write as
// a success. Prisma's update/delete reject when no row matches { id, userId }.

export const SaveUpdatedCode = async (playgroundId: string, data: TemplateFolder) => {
    const userId = await requireUserId();

    // Doubles as the ownership check, and keeps "most recently updated" accurate
    await db.playground.update({
        where: { id: playgroundId, userId },
        data: { updatedAt: new Date() },
    });

    const content = JSON.stringify(data);
    await db.templateFile.upsert({
        where: { playgroundId },
        update: { content },
        create: { playgroundId, content },
    });
};

export const deleteProjectById = async (id: string) => {
    const userId = await requireUserId();
    await db.playground.delete({ where: { id, userId } });
    revalidatePath("/dashboard");
};

export const editProjectById = async (id: string, data: { title: string, description: string }) => {
    const userId = await requireUserId();
    await db.playground.update({
        where: { id, userId },
        // picked field by field: `data` comes from the client and could carry a userId
        data: { title: data.title, description: data.description },
    });
    revalidatePath("/dashboard");
};

export const duplicateProjectById = async (id: string) => {
    const userId = await requireUserId();

    const original = await db.playground.findUnique({
        where: { id, userId },
        include: { templateFiles: true },
    });
    if (!original) throw new Error("Playground not found");

    const duplicate = await db.playground.create({
        data: {
            title: `${original.title} (Copy)`,
            description: original.description,
            template: original.template,
            userId,
            templateFiles: {
                create: original.templateFiles.map((file) => ({
                    content: file.content ?? "",
                })),
            },
        },
    });

    revalidatePath("/dashboard");
    return duplicate;
};
