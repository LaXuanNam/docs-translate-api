import { AIModelProvider, DossierPermissionType, DossierRoleType, LanguageCode, PermissionTypeOfSystem, PrismaClient, ProjectRolePermissionType, ProjectRoleType, RoleOfSystem, Status_user } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    const allPermissionsSystem = Object.values(PermissionTypeOfSystem);
    const allPermissionsDossier = Object.values(DossierPermissionType);
    const allPermissionsProject = Object.values(ProjectRolePermissionType);
    const allSystemRoles = Object.values(RoleOfSystem);
    const allDossierRoles = Object.values(DossierRoleType);
    const allProjectRoles = Object.values(ProjectRoleType);
    const allLanguageCode = Object.values(LanguageCode);
    const taskPermissions = [
        ...allPermissionsSystem.map((name) =>
            prisma.systemPermission.upsert({ where: { permission_type: name }, update: {}, create: { permission_type: name } })
        ),
        ...allPermissionsDossier.map((name) =>
            prisma.dossierPermission.upsert({ where: { dossier_type: name }, update: {}, create: { dossier_type: name } })
        ),
        ...allPermissionsProject.map((name) =>
            prisma.projectPermission.upsert({ where: { permission_type: name }, update: {}, create: { permission_type: name } })
        ),
        ...allSystemRoles.map((name) =>
            prisma.systemRole.upsert({ where: { role_name: name }, update: {}, create: { role_name: name } })
        ),
        ...allDossierRoles.map((name) =>
            prisma.dossierRole.upsert({ where: { role_type: name }, update: {}, create: { role_type: name } })
        ),
        ...allProjectRoles.map((name) =>
            prisma.projectRole.upsert({ where: { role_type: name }, update: {}, create: { role_type: name } })
        ),
        ...allLanguageCode.map((name) =>
            prisma.language.upsert({ where: { language_code: name }, update: {}, create: { language_code: name } })
        ),
    ];

    await prisma.$transaction(taskPermissions);

    const fullSystemPermission = await prisma.systemPermission.findMany({});
    const fullDossierPermission = await prisma.dossierPermission.findMany({});
    const fullProjectPermission = await prisma.projectPermission.findMany({});

    const fullSystemRole = await prisma.systemRole.findMany({});
    const fullDossierRole = await prisma.dossierRole.findMany({});
    const fullProjectRole = await prisma.projectRole.findMany({});

    const systemAdminRoleId = fullSystemRole.find((role) => role.role_name === RoleOfSystem.ADMIN)?.system_role_id;
    const dossierOwnerRoleId = fullDossierRole.find((role) => role.role_type === DossierRoleType.OWNER)?.dossier_role_id;
    const projectOwnerRoleId = fullProjectRole.find((role) => role.role_type === ProjectRoleType.OWNER)?.project_role_id;

    const systemUserRoleId = fullSystemRole.find((role) => role.role_name === RoleOfSystem.USER)?.system_role_id;
    const dossierEditRoleId = fullDossierRole.find((role) => role.role_type === DossierRoleType.EDITOR)?.dossier_role_id;
    const projectEditRoleId = fullProjectRole.find((role) => role.role_type === ProjectRoleType.EDITOR)?.project_role_id;

    const dossierViewerRoleId = fullDossierRole.find((role) => role.role_type === DossierRoleType.VIEWER)?.dossier_role_id;
    const projectViewerRoleId = fullProjectRole.find((role) => role.role_type === ProjectRoleType.VIEWER)?.project_role_id;

    const taskRolePermissionOwner = [
        ...fullSystemPermission.map(sp =>
            prisma.systemRolePermission.upsert({
                where: {
                    system_role_id_system_permission_id: {
                        system_role_id: systemAdminRoleId!,
                        system_permission_id: sp.system_permission_id,
                    },
                },
                update: {},
                create: {
                    system_role_id: systemAdminRoleId!,
                    system_permission_id: sp.system_permission_id,
                },
            })
        ),
        ...fullDossierPermission.map(dp =>
            prisma.dossierRolePermission.upsert({
                where: {
                    dossier_role_id_dossier_permission_id: {
                        dossier_role_id: dossierOwnerRoleId!,
                        dossier_permission_id: dp.dossier_permission_id,
                    },
                },
                update: {},
                create: {
                    dossier_role_id: dossierOwnerRoleId!,
                    dossier_permission_id: dp.dossier_permission_id,
                },
            })
        ),
        ...fullProjectPermission.map(pp =>
            prisma.projectRolePermission.upsert({
                where: {
                    project_role_id_project_permission_id: {
                        project_role_id: projectOwnerRoleId!,
                        project_permission_id: pp.project_permission_id,
                    },
                },
                update: {},
                create: {
                    project_role_id: projectOwnerRoleId!,
                    project_permission_id: pp.project_permission_id,
                },
            })
        )
    ]

    await prisma.$transaction(taskRolePermissionOwner);

    const systemUserAllowed: PermissionTypeOfSystem[] = [
        PermissionTypeOfSystem.TRANSLATE_DOCS,
        PermissionTypeOfSystem.TRANSLATE_FILE,
        PermissionTypeOfSystem.CREATE_PROJECT,
        PermissionTypeOfSystem.READ_PROJECT,
        PermissionTypeOfSystem.UPDATE_PROJECT,
        PermissionTypeOfSystem.DELETE_PROJECT,
        PermissionTypeOfSystem.CREATE_GLOSSARY,
        PermissionTypeOfSystem.READ_GLOSSARY,
        PermissionTypeOfSystem.UPDATE_GLOSSARY,
        PermissionTypeOfSystem.DELETE_GLOSSARY,
        PermissionTypeOfSystem.CREATE_TRANSLATION_MEMORY,
        PermissionTypeOfSystem.READ_TRANSLATION_MEMORY,
        PermissionTypeOfSystem.UPDATE_TRANSLATION_MEMORY,
        PermissionTypeOfSystem.DELETE_TRANSLATION_MEMORY,
        PermissionTypeOfSystem.CREATE_PROFILES,
        PermissionTypeOfSystem.READ_PROFILES,
        PermissionTypeOfSystem.UPDATE_PROFILES,
        PermissionTypeOfSystem.DELETE_PROFILES,
    ]

    for (const perm of fullSystemPermission.filter(p => systemUserAllowed.includes(p.permission_type))) {
        await prisma.systemRolePermission.upsert({
            where: {
                system_role_id_system_permission_id: {
                    system_role_id: systemUserRoleId!,
                    system_permission_id: perm.system_permission_id,
                },
            },
            update: {},
            create: {
                system_role_id: systemUserRoleId!,
                system_permission_id: perm.system_permission_id,
            },
        });
    }

    const projectEditorAllowed: ProjectRolePermissionType[] = [
        ProjectRolePermissionType.DELETE_PROJECT,
        ProjectRolePermissionType.UPDATE_PROJECT,
        ProjectRolePermissionType.READ_PROJECT,
        ProjectRolePermissionType.ADD_MEMBER,
        ProjectRolePermissionType.DELETE_MEMBER,
        ProjectRolePermissionType.UPDATE_MEMBER,
        ProjectRolePermissionType.TRANSLATIONS_TEXT,
        ProjectRolePermissionType.TRANSLATIONS_FILE,
        ProjectRolePermissionType.READ_TEXT,
        ProjectRolePermissionType.READ_FILE,
    ];

    for (const perm of fullProjectPermission.filter(p => projectEditorAllowed.includes(p.permission_type))) {
        await prisma.projectRolePermission.upsert({
            where: {
                project_role_id_project_permission_id: {
                    project_role_id: projectEditRoleId!,
                    project_permission_id: perm.project_permission_id,
                },
            },
            update: {},
            create: {
                project_role_id: projectEditRoleId!,
                project_permission_id: perm.project_permission_id,
            },
        });
    }

    const projectViewerAllowed: ProjectRolePermissionType[] = [
        ProjectRolePermissionType.READ_PROJECT,
        ProjectRolePermissionType.READ_TEXT,
        ProjectRolePermissionType.READ_FILE,
    ];

    for (const perm of fullProjectPermission.filter(p => projectViewerAllowed.includes(p.permission_type))) {
        await prisma.projectRolePermission.upsert({
            where: {
                project_role_id_project_permission_id: {
                    project_role_id: projectViewerRoleId!,
                    project_permission_id: perm.project_permission_id,
                },
            },
            update: {},
            create: {
                project_role_id: projectViewerRoleId!,
                project_permission_id: perm.project_permission_id,
            },
        });
    }

    const dossierEditorAllowed: DossierPermissionType[] = [
        DossierPermissionType.READ_DOSSIER,
        DossierPermissionType.UPDATE_DOSSIER,
        DossierPermissionType.ADD_MEMBER,
        DossierPermissionType.DELETE_MEMBER,
        DossierPermissionType.UPDATE_MEMBER,
        DossierPermissionType.READ_RESOURCE,
        DossierPermissionType.ADD_RESOURCE,
        DossierPermissionType.DELETE_RESOURCE,
    ];

    for (const perm of fullDossierPermission.filter(p => dossierEditorAllowed.includes(p.dossier_type))) {
        await prisma.dossierRolePermission.upsert({
            where: {
                dossier_role_id_dossier_permission_id: {
                    dossier_role_id: dossierEditRoleId!,
                    dossier_permission_id: perm.dossier_permission_id,
                },
            },
            update: {},
            create: {
                dossier_role_id: dossierEditRoleId!,
                dossier_permission_id: perm.dossier_permission_id,
            },
        });
    }

    const dossierViewerAllowed: DossierPermissionType[] = [
        DossierPermissionType.READ_DOSSIER,
        DossierPermissionType.READ_RESOURCE,
    ];

    for (const perm of fullDossierPermission.filter(p => dossierViewerAllowed.includes(p.dossier_type))) {
        await prisma.dossierRolePermission.upsert({
            where: {
                dossier_role_id_dossier_permission_id: {
                    dossier_role_id: dossierViewerRoleId!,
                    dossier_permission_id: perm.dossier_permission_id,
                },
            },
            update: {},
            create: {
                dossier_role_id: dossierViewerRoleId!,
                dossier_permission_id: perm.dossier_permission_id,
            },
        });
    }

    if (systemAdminRoleId) {
        await prisma.user.upsert({
            where: {
                email: 'nam.laxuan@amela.vn',
            },
            update: {
                status: Status_user.ACTIVE,
                deleted_at: null
            },
            create: {
                name: 'Lã Xuân Nam',
                email: 'nam.laxuan@amela.vn',
                system_role_id: systemAdminRoleId,
                status: Status_user.ACTIVE
            }
        })
        await prisma.user.upsert({
            where: {
                email: 'dat.dotien@amela.vn',
            },
            update: {
                status: Status_user.ACTIVE,
                deleted_at: null
            },
            create: {
                name: 'Do Tien Dat',
                email: 'dat.dotien@amela.vn',
                system_role_id: systemAdminRoleId,
                status: Status_user.ACTIVE
            }
        })
        await prisma.user.upsert({
            where: {
                email: 'huong.hoanglan@amela.vn',
            },
            update: {
                status: Status_user.ACTIVE,
                deleted_at: null
            },
            create: {
                name: 'Hoang Lan Huong',
                email: 'huong.hoanglan@amela.vn',
                system_role_id: systemAdminRoleId,
                status: Status_user.ACTIVE
            }
        })
        await prisma.user.upsert({
            where: {
                email: 'duc.cao@amela.vn',
            },
            update: {
                status: Status_user.ACTIVE,
                deleted_at: null
            },
            create: {
                name: 'Cao Minh Quy Duc',
                email: 'duc.cao@amela.vn',
                system_role_id: systemAdminRoleId,
                status: Status_user.ACTIVE
            }
        })
    }

    const allAIModelProvider = Object.values(AIModelProvider);

    const nameModel: Record<AIModelProvider, string[]> = {
        [AIModelProvider.OpenAI]: ['gpt-4o', 'gpt-4o-mini', 'gpt-5'],
        [AIModelProvider.Anthropic]: ['claude-2', 'claude-instant-1', 'claude-3-5-sonnet', 'claude-3-5-haiku'],
        [AIModelProvider.Google]: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-pro'],
        [AIModelProvider.Groq]: ['llama-3.1-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768', 'gemma-7b-it'],
        [AIModelProvider.xAI]: ['grok-beta', 'grok-2'],
    }

    for (const provider of allAIModelProvider) {
        for (const name of nameModel[provider]) {
            await prisma.aIModelSpec.upsert({
                where: {
                    provider_name_unique: {
                        provider: provider,
                        name_model: name
                    }
                },
                update: {},
                create: {
                    provider: provider,
                    name_model: name
                }
            })
        }
    }
}

main()
    .catch(e => {
        console.log(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });