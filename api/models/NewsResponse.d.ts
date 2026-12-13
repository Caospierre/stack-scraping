export interface NewsResponse {
  timestamp: string;
  filter: "all" | "long" | "short";
  /**
   * @maxItems 30
   */
  stories: Story[];
}
export interface Story {
  rank: number;
  title: string;
  points: number;
  comments: number;
}
