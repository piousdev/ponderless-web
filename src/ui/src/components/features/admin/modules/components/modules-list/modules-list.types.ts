/**
 * ModulesList Component Types
 */

import type { Module } from "../../modules.types";

export interface ModulesListProps {
	readonly onModuleSelect?: (module: Module) => void;
	readonly onCreateClick?: () => void;
}
