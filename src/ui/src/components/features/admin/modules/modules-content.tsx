/**
 * ModulesContent - Main modules management page content
 *
 * Displays the module list with filters, pagination, and bulk actions.
 * Wraps content in QueryProvider for React Query support.
 */

import { useCallback, useState } from "react";
import { AdminPageHeader } from "@/components/features/admin";
import { QueryProvider } from "@/lib/query";
import { ModuleFormDialog, ModulesList } from "./components";
import type { Module, ModulesContentProps } from "./modules.types";

/**
 * ModulesContent component - Main page content for module management
 *
 * @example
 * ```tsx
 * <ModulesContent user={currentUser} />
 * ```
 */
export function ModulesContent({ user: _user }: ModulesContentProps) {
	const [createDialogOpen, setCreateDialogOpen] = useState(false);
	const [editModule, setEditModule] = useState<Module | null>(null);

	const handleModuleSelect = useCallback((selectedModule: Module) => {
		// Navigate to module detail page
		window.location.href = `/admin/modules/${selectedModule.id}`;
	}, []);

	const handleCreateClick = useCallback(() => {
		setCreateDialogOpen(true);
	}, []);

	const _handleEditClick = useCallback((module: Module) => {
		setEditModule(module);
	}, []);

	return (
		<QueryProvider>
			<div className="space-y-6">
				<AdminPageHeader
					title="Module Management"
					description="Manage learning modules, their exercises, and display order."
					testId="modules-header"
				/>

				<ModulesList onModuleSelect={handleModuleSelect} onCreateClick={handleCreateClick} />

				{/* Create Module Dialog */}
				<ModuleFormDialog
					open={createDialogOpen}
					onOpenChange={setCreateDialogOpen}
					module={null}
				/>

				{/* Edit Module Dialog */}
				<ModuleFormDialog
					open={!!editModule}
					onOpenChange={(open) => !open && setEditModule(null)}
					module={editModule}
				/>
			</div>
		</QueryProvider>
	);
}
