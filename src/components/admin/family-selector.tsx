'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import type { Family } from '@/lib/types';
import { collection } from 'firebase/firestore';

type FamilySelectorProps = {
  selectedFamilyId: string;
  onFamilyChange: (familyId: string) => void;
};

export function FamilySelector({ selectedFamilyId, onFamilyChange }: FamilySelectorProps) {
  const firestore = useFirestore();
  const { data: families, isLoading } = useCollection<Family>(
    useMemoFirebase(() => firestore ? collection(firestore, 'families') : null, [firestore])
  );

  return (
    <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center">
        <span className="text-sm font-medium">Viewing Family:</span>
        <Select value={selectedFamilyId} onValueChange={onFamilyChange}>
        <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Select a family" />
        </SelectTrigger>
        <SelectContent>
            {isLoading ? (
                <SelectItem value="loading" disabled>Loading...</SelectItem>
            ) : (
                families?.map((family) => (
                    <SelectItem key={family.id} value={family.id}>
                        {family.name}
                    </SelectItem>
                ))
            )}
        </SelectContent>
        </Select>
    </div>
  );
}
