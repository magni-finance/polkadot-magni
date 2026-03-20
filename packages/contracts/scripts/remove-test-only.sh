#!/usr/bin/env bash

# Script to remove .only from describe.only and it.only in test files
# This ensures no focused tests remain in the codebase
# # Remove .only from all test files in current directory
# ./scripts/remove-test-only.sh
#
# # Preview changes without modifying files
# ./scripts/remove-test-only.sh --dry-run
#
# # Process specific directory
# ./scripts/remove-test-only.sh --dir ./test
#
# # Verbose output
# ./scripts/remove-test-only.sh -v
#
# # Show help
# ./scripts/remove-test-only.sh --help


set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Counter for modified files
modified_count=0

# Function to print colored output
print_color() {
    echo -e "${1}${2}${NC}"
}

# Default test file patterns
TEST_PATTERNS=(
    "*.test.ts"
    "*.test.js"
    "*.test.tsx"
    "*.test.jsx"
    "*.spec.ts"
    "*.spec.js"
    "*.spec.tsx"
    "*.spec.jsx"
)

# Parse command line arguments
DRY_RUN=false
DIRECTORY="."
VERBOSE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --dry-run|-d)
            DRY_RUN=true
            shift
            ;;
        --dir)
            DIRECTORY="$2"
            shift 2
            ;;
        --verbose|-v)
            VERBOSE=true
            shift
            ;;
        --help|-h)
            echo "Usage: $0 [OPTIONS]"
            echo ""
            echo "Remove .only from describe.only and it.only in test files"
            echo ""
            echo "Options:"
            echo "  -d, --dry-run    Show what would be changed without modifying files"
            echo "  --dir <path>     Directory to search for test files (default: current directory)"
            echo "  -v, --verbose    Show detailed output"
            echo "  -h, --help       Show this help message"
            echo ""
            echo "Examples:"
            echo "  $0                    # Remove .only from all test files in current directory"
            echo "  $0 --dry-run          # Preview changes without modifying files"
            echo "  $0 --dir ./test       # Process test files in specific directory"
            echo "  $0 -v                 # Show verbose output"
            exit 0
            ;;
        *)
            print_color "$RED" "Unknown option: $1"
            echo "Use --help for usage information"
            exit 1
            ;;
    esac
done

print_color "$GREEN" "=== Removing .only from test files ==="
echo "Directory: $DIRECTORY"

if [ "$DRY_RUN" = true ]; then
    print_color "$YELLOW" "DRY RUN MODE - No files will be modified"
fi

echo ""

# Function to process a single file
process_file() {
    local file="$1"
    local temp_file="${file}.tmp"

    # Check if file contains .only
    if grep -q '\(describe\|it\)\.only' "$file"; then
        if [ "$VERBOSE" = true ]; then
            print_color "$YELLOW" "Processing: $file"
        fi

        # Count occurrences before processing
        local only_count=$(grep -c '\(describe\|it\)\.only' "$file" || true)

        if [ "$DRY_RUN" = true ]; then
            print_color "$YELLOW" "  Would remove $only_count occurrence(s) of .only from $file"

            # Show the lines that would be changed in verbose mode
            if [ "$VERBOSE" = true ]; then
                echo "  Lines that would be modified:"
                grep -n '\(describe\|it\)\.only' "$file" | while IFS= read -r line; do
                    echo "    $line"
                done
            fi
        else
            # Create backup
            cp "$file" "$temp_file"

            # Remove .only from describe.only and it.only
            # Using sed with different syntax for macOS/BSD and GNU sed compatibility
            if [[ "$OSTYPE" == "darwin"* ]]; then
                # macOS/BSD sed
                sed -i '' 's/describe\.only(/describe(/g' "$file"
                sed -i '' 's/it\.only(/it(/g' "$file"
            else
                # GNU sed
                sed -i 's/describe\.only(/describe(/g' "$file"
                sed -i 's/it\.only(/it(/g' "$file"
            fi

            # Check if file was actually modified
            if ! cmp -s "$file" "$temp_file"; then
                print_color "$GREEN" "  ✓ Removed $only_count occurrence(s) of .only from $file"
                ((modified_count++))

                # Show diff in verbose mode
                if [ "$VERBOSE" = true ]; then
                    echo "  Changes made:"
                    diff "$temp_file" "$file" | grep -E "^[<>]" | head -10 || true
                fi
            fi

            # Clean up temp file
            rm -f "$temp_file"
        fi
    elif [ "$VERBOSE" = true ]; then
        echo "  Skipping: $file (no .only found)"
    fi
}

# Find and process all test files
total_files=0
files_with_only=0

for pattern in "${TEST_PATTERNS[@]}"; do
    while IFS= read -r -d '' file; do
        ((total_files++))

        # Check if file contains .only before processing
        if grep -q '\(describe\|it\)\.only' "$file"; then
            ((files_with_only++))
            process_file "$file"
        elif [ "$VERBOSE" = true ]; then
            echo "Skipping: $file (no .only found)"
        fi
    done < <(find "$DIRECTORY" -type f -name "$pattern" -print0 2>/dev/null)
done

# Print summary
echo ""
print_color "$GREEN" "=== Summary ==="
echo "Total test files scanned: $total_files"
echo "Files with .only found: $files_with_only"

if [ "$DRY_RUN" = true ]; then
    print_color "$YELLOW" "Files that would be modified: $files_with_only"
    if [ "$files_with_only" -gt 0 ]; then
        echo ""
        print_color "$YELLOW" "Run without --dry-run to apply changes"
    fi
else
    print_color "$GREEN" "Files modified: $modified_count"
fi

# Exit with appropriate code
if [ "$files_with_only" -gt 0 ] && [ "$DRY_RUN" = true ]; then
    exit 1  # Exit with error if .only found in dry-run mode (useful for CI)
elif [ "$modified_count" -gt 0 ] && [ "$DRY_RUN" = false ]; then
    exit 0  # Success if files were modified
elif [ "$files_with_only" -eq 0 ]; then
    print_color "$GREEN" "No .only statements found - all tests are clean!"
    exit 0
fi
