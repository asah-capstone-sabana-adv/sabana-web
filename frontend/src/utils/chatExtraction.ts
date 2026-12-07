export interface ChatFormatWarningInput {
  hasExtracted: boolean;
  manualFromFailure?: boolean;
  itemCount: number;
}

export function shouldShowChatFormatWarning({
  hasExtracted,
  manualFromFailure,
  itemCount,
}: ChatFormatWarningInput): boolean {
  return hasExtracted && !manualFromFailure && itemCount === 0;
}
