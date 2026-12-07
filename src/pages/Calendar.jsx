import Page from '../components/Page'
import YearCalendar from '../components/YearCalendar'
import { useMarks } from '../hooks/useMarks'

export default function Calendar() {
  const marks = useMarks('days')
  return <Page name="calendar"><YearCalendar dayPath="/day" marks={marks} /></Page>
}
export function StudyCalendar() {
  const marks = useMarks('study')
  return <Page name="calendar"><YearCalendar title="study 2027" dayPath="/study" monthLinks={false} marks={marks} /></Page>
}
