export interface MappedError {
  status: number;
  code: string;
  message: string;
  details?: string[];
  /** Unexpected failures are logged with their stack; expected ones are not. */
  unexpected: boolean;
}
