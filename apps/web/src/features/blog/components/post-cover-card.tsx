import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function PostCoverCard({
  coverImageUrl,
  previewCover,
  setCoverImageUrl,
}: {
  coverImageUrl: string;
  previewCover: string;
  setCoverImageUrl: React.Dispatch<React.SetStateAction<string>>;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Gambar Sampul (URL)</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="post-cover" className="text-xs text-muted-foreground">
            Mendukung tautan berbagi Google Drive publik atau URL gambar http/https.
          </Label>
          <Input
            id="post-cover"
            value={coverImageUrl}
            onChange={(e) => setCoverImageUrl(e.target.value)}
            placeholder="https://drive.google.com/file/d/.../view"
          />
        </div>
        {previewCover && (
          <div className="aspect-16/10 overflow-hidden rounded-lg border bg-muted/20">
            <img
              src={previewCover}
              alt="Pratinjau gambar sampul"
              className="size-full object-cover"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
