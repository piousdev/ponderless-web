// Main exports

// Components
export { ModuleFormDialog, ModulesList } from "./components";
// Hooks
export {
	modulesQueryKeys,
	useBatchModules,
	useCreateModule,
	useDeleteModule,
	useModule,
	useModuleExercises,
	useModules,
	useReorderModules,
	useUpdateModule,
} from "./hooks";
export { ModuleDetailContent } from "./module-detail-content";
// Types
export type {
	CreateModuleData,
	Module,
	ModuleDetailProps,
	ModuleDetailResponse,
	ModuleExercise,
	ModuleFilters,
	ModuleStats,
	ModulesContentProps,
	ModulesListResponse,
	ModuleWithStats,
	PipelinePhase,
	UpdateModuleData,
} from "./modules.types";
export { ModulesContent } from "./modules-content";
