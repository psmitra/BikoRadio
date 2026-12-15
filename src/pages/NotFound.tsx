import { faCompass } from '@fortawesome/free-solid-svg-icons'
import { Link } from 'react-router-dom'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import EmptyState from '../components/ui/EmptyState'

export default function NotFound() {
  return (
    <Card className="mx-auto max-w-xl">
      <EmptyState
        icon={faCompass}
        title="Page not found"
        message="The page you’re looking for doesn’t exist or has moved."
        action={<Link to="/"><Button tabIndex={-1}>Back to Discover</Button></Link>}
      />
    </Card>
  )
}
