import ActivityCard from "./activitycard";

export default function ActivityList({ data }) {
  return (
    <div className="grid">
      {data.map((item) => (
        <ActivityCard key={item.id} info={item} />
      ))}
    </div>
  );
}