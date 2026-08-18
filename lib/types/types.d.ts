/** Host plugin configuration after schema defaults are applied. */
export interface ResolvedConfig {
    /** Maximum number of commands discovered per workspace (defensive cap). */
    readonly maxCommands: number;
    /** Extra directories (beyond project + global) scanned for `*.md` commands. */
    readonly commandsDirs: readonly string[];
}
