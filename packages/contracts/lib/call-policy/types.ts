export interface Types {
  /**
   * Array of data
   */
  values: Value[];
  [property: string]: any;
}

export interface Value {
  $comment?: string;
  /**
   * Message call target contract name or address
   */
  contract: Contract;
  /**
   * Description of the data
   */
  description?: string;
  /**
   * Array of function data
   */
  methods: Method[];
}

/**
 * Message call target contract name or address
 */
export interface Contract {
  $comment?: string;
  /**
   * Contract address (EIP-55 checksum)
   */
  address?: string;
  /**
   * Contract artifact name or full qualified path
   */
  artifact?: string;
  /**
   * Contract name
   */
  name?: string;
}

export interface Method {
  $comment?: string;
  /**
   * Allowed function type
   */
  allowedType: AllowedType;
  /**
   * Function name
   */
  name?: string;
  /**
   * 4 bytes function selector
   */
  selector?: string;
}

/**
 * Allowed function type
 */
export enum AllowedType {
  CheckSolvency = 'CHECK_SOLVENCY',
  NoCheck = 'NO_CHECK',
  None = 'NONE',
}
