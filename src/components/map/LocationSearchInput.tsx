import { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Search, X, MapPin, Loader2, Navigation } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SearchResult {
  place_id: string;
  display_name: string;
  lat: string;
  lon: string;
  type?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    road?: string;
    neighbourhood?: string;
    suburb?: string;
  };
}

interface LocationSearchInputProps {
  onPlaceSelect: (result: {
    lat: number;
    lng: number;
    address: string;
    city?: string;
  }) => void;
  placeholder?: string;
  className?: string;
}

export function LocationSearchInput({ onPlaceSelect, placeholder = "Search location...", className }: LocationSearchInputProps) {
  const [inputValue, setInputValue] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const debounceRef = useRef<NodeJS.Timeout>();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Search Nominatim
  const searchLocations = async (query: string) => {
    if (query.length < 3) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=6&countrycodes=in&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'FindMyParking/1.0'
          }
        }
      );
      const data = await response.json();
      setResults(data);
      setShowDropdown(data.length > 0);
      setHighlightedIndex(-1);
    } catch (error) {
      console.error('Search failed:', error);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (inputValue.length >= 3) {
      debounceRef.current = setTimeout(() => {
        searchLocations(inputValue);
      }, 300);
    } else {
      setResults([]);
      setShowDropdown(false);
    }

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [inputValue]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = useCallback((result: SearchResult) => {
    const city = result.address?.city || result.address?.town || result.address?.village || '';
    setInputValue(formatShortAddress(result));
    setShowDropdown(false);
    setHighlightedIndex(-1);
    onPlaceSelect({
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      address: result.display_name,
      city
    });
  }, [onPlaceSelect]);

  const handleClear = () => {
    setInputValue('');
    setResults([]);
    setShowDropdown(false);
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown || results.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => (prev < results.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : results.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < results.length) {
          handleSelect(results[highlightedIndex]);
        }
        break;
      case 'Escape':
        setShowDropdown(false);
        setHighlightedIndex(-1);
        break;
    }
  };

  // Format short address for display
  const formatShortAddress = (result: SearchResult) => {
    const parts: string[] = [];
    if (result.address?.road) parts.push(result.address.road);
    if (result.address?.neighbourhood || result.address?.suburb) {
      parts.push(result.address.neighbourhood || result.address.suburb || '');
    }
    const city = result.address?.city || result.address?.town || result.address?.village;
    if (city) parts.push(city);
    if (result.address?.state) parts.push(result.address.state);
    
    return parts.length > 0 ? parts.join(', ') : result.display_name;
  };

  // Get primary and secondary text
  const getPrimaryText = (result: SearchResult) => {
    if (result.address?.road) return result.address.road;
    if (result.address?.neighbourhood) return result.address.neighbourhood;
    if (result.address?.suburb) return result.address.suburb;
    const city = result.address?.city || result.address?.town || result.address?.village;
    if (city) return city;
    return result.display_name.split(',')[0];
  };

  const getSecondaryText = (result: SearchResult) => {
    const parts: string[] = [];
    const city = result.address?.city || result.address?.town || result.address?.village;
    if (city && !result.display_name.split(',')[0].includes(city)) {
      parts.push(city);
    }
    if (result.address?.state) parts.push(result.address.state);
    return parts.join(', ');
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative group">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground transition-colors group-focus-within:text-primary" />
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onFocus={() => results.length > 0 && setShowDropdown(true)}
          onKeyDown={handleKeyDown}
          className="pl-10 pr-10 h-12 rounded-xl transition-all duration-200 focus:ring-2 focus:ring-primary/20"
        />
        {isSearching ? (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-primary animate-spin" />
        ) : inputValue && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1 rounded-full hover:bg-muted"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Results dropdown */}
      {showDropdown && results.length > 0 && (
        <div 
          className="absolute top-full left-0 right-0 mt-2 z-[9999] bg-background border border-border rounded-xl shadow-xl overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200"
          style={{ maxHeight: '320px', overflowY: 'auto' }}
        >
          <div className="p-2.5 border-b border-border bg-muted/30">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Search className="w-3 h-3" />
                <span>Searching: "<span className="font-medium text-foreground">{inputValue}</span>"</span>
              </p>
              <span className="text-xs text-muted-foreground">
                {results.length} result{results.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
          <div className="py-1">
            {results.map((result, index) => (
              <button
                key={result.place_id}
                type="button"
                onClick={() => handleSelect(result)}
                onMouseEnter={() => setHighlightedIndex(index)}
                className={cn(
                  "w-full px-3 py-3 text-left flex items-start gap-3 transition-colors duration-150",
                  highlightedIndex === index 
                    ? "bg-primary/10" 
                    : "hover:bg-muted/50"
                )}
              >
                <div className={cn(
                  "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors",
                  highlightedIndex === index 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted text-muted-foreground"
                )}>
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "font-medium truncate transition-colors",
                    highlightedIndex === index && "text-primary"
                  )}>
                    {getPrimaryText(result)}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {getSecondaryText(result)}
                  </p>
                </div>
              </button>
            ))}
          </div>
          <div className="p-2 border-t border-border bg-muted/30">
            <p className="text-[10px] text-muted-foreground text-center">
              Use ↑↓ to navigate, Enter to select
            </p>
          </div>
        </div>
      )}

      {/* No results state */}
      {showDropdown && results.length === 0 && inputValue.length >= 3 && !isSearching && (
        <div className="absolute top-full left-0 right-0 mt-2 z-[9999] bg-background border border-border rounded-xl shadow-xl p-6 text-center animate-in fade-in-0 zoom-in-95 duration-200">
          <MapPin className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm font-medium">No locations found</p>
          <p className="text-xs text-muted-foreground mt-1">Try a different search term</p>
        </div>
      )}
    </div>
  );
}
