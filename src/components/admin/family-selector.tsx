'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { families } from '@/lib/data';

type FamilySelectorProps = {
  selectedFamilyId: string;
  onFamilyChange: (familyId: string) => void;
};

export function FamilySelector({ selectedFamilyId, onFamilyChange }: FamilySelectorProps) {
  return (
    <div className="flex items-center gap-2">
        <span className="text-sm font-medium">Viewing Family:</span>
        <Select value={selectedFamilyId} onValueChange={onFamilyChange}>
        <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select a family" />
        </SelectTrigger>
        <SelectContent>
            {families.map((family) => (
            <SelectItem key={family.id} value={family.id}>
                {family.name}
            </SelectItem>
            ))}
        </SelectContent>
        </Select>
    </div>
  );
}
