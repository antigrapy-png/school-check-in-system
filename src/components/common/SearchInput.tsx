import React from 'react';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const SearchInput: React.FC<SearchInputProps> = ({ value, onChange, placeholder = 'Cari...' }) => (
  <div className="relative">
    <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
    <Input className="pl-10" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
  </div>
);

export default SearchInput;
