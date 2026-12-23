import type { ReactNode } from 'react';
import {
  Command,
  Condition,
  Defer,
  Display,
  Each,
  Form,
  InfiniteQuery,
  Param,
  Query,
  RequestParam,
  State,
} from '@krutoo/bdui';
import { Button } from '#components/button/mod.ts';
import { Flex } from '#components/flex/mod.ts';
import { Heading } from '#components/heading/mod.ts';
import { Input } from '#components/input/mod.ts';
import { Layout } from '#components/layout/mod.ts';
import { Modal } from '#components/modal/mod.ts';
import { Option } from '#components/option/mod.ts';
import { Paragraph } from '#components/paragraph/paragraph.tsx';
import { Select } from '#components/select/mod.ts';
import { Skeleton } from '#components/skeleton/mod.ts';
import { Table } from '#components/table/mod.ts';
import { Text } from '#components/text/mod.ts';
import { Widget } from '#components/widget/mod.ts';

export function ExamplePage(): ReactNode {
  return (
    <Layout>
      <Layout.Main>
        <Widget>
          <Heading level='2'>Using State element</Heading>
          <Paragraph>Simple counter as example</Paragraph>

          {/* value is a JSON-number */}
          <State id='counter'>
            <Param type='int' value='0' />
          </State>

          <Paragraph>
            Count is <Display of='{{ stateOf("counter") }}' />
          </Paragraph>

          <State.Insertion id='counter_inc' target='counter'>
            <Param type='int' value='{{ stateOf("counter") + 1 }}' />
          </State.Insertion>

          <State.Insertion id='counter_dec' target='counter'>
            <Param type='int' value='{{ stateOf("counter") - 1 }}' />
          </State.Insertion>

          <Flex gap='12px'>
            <Button command='run' commandFor='counter_dec'>
              -
            </Button>
            <Button command='run' commandFor='counter_inc'>
              +
            </Button>
          </Flex>
        </Widget>

        <Widget>
          <Heading level='2'>Using Defer element</Heading>
          <Paragraph>Defer element fetches markup by HTTP</Paragraph>

          <Defer id='status_info' resource='/api/bdui/status?delay=250' method='GET' />

          <Condition if='{{ isPending("status_info") }}'>
            <Skeleton preset='paragraph' />
          </Condition>

          <Flex>
            <Button command='open' commandFor='status_modal'>
              Change
            </Button>
          </Flex>
        </Widget>

        <Widget>
          <Heading level='2'>Using Query element</Heading>
          <Paragraph>To fetch any JSON and display it by templating via expressions</Paragraph>

          <Query id='users' resource='/api/users?delay=500' />

          <Condition if='{{ statusOf("users") == "pending" }}'>
            <Text value='Loading...' />
          </Condition>

          <Each of='{{ dataOf("users") }}' as='$user'>
            <Paragraph>
              <Display of='{{ $index + 1 }}' />) <Display of='{{ $user.firstname }}' />
            </Paragraph>
          </Each>
        </Widget>

        <Widget>
          <Heading level='2'>Just markup</Heading>
          <Paragraph>With atomic defers</Paragraph>

          <Defer id='users_domain_slot' resource='/api/bdui/users?delay=750' method='GET' />

          <Condition if='{{ isPending("users_domain_slot") }}'>
            <Skeleton preset='text' />
          </Condition>

          <Table>
            <Table.Head>
              <Table.Row>
                <Table.Cell>Foo</Table.Cell>
                <Table.Cell>Bar</Table.Cell>
                <Table.Cell>Baz</Table.Cell>
              </Table.Row>
            </Table.Head>
            <Table.Body>
              <Table.Row>
                <Table.Cell>1</Table.Cell>
                <Table.Cell>2</Table.Cell>
                <Table.Cell>3</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell>4</Table.Cell>
                <Table.Cell>5</Table.Cell>
                <Table.Cell>6</Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table>
        </Widget>

        <Widget>
          <Heading level='2'>Dynamic form</Heading>
          <Paragraph>You can add/remove some fields</Paragraph>

          {/* value is a JSON-array */}
          <State id='dynamic_form'>
            <Param path='[0].id' value='foo' />
            <Param path='[0].value' value='foo' />

            <Param path='[1].id' value='bar' />
            <Param path='[1].value' value='bar' />

            <Param path='[2].id' value='baz' />
            <Param path='[2].value' value='baz' />
          </State>

          <Each of='{{ stateOf("dynamic_form") }}' indexAs='$i' keyBy='{{ $item.id }}'>
            <Flex grow gap='10px'>
              <Input placeholder='{{ $item.value }}' />

              <Condition if='{{ stateOf("dynamic_form").length > 1 }}'>
                <State.Removal
                  id='{{ concat("dynamic_form/remove_item:", $i) }}'
                  target='dynamic_form'
                  from='{{ concat("[", $i, "]") }}'
                />
                <Button command='run' commandFor='{{ concat("dynamic_form/remove_item:", $i) }}'>
                  Remove
                </Button>
              </Condition>
            </Flex>
          </Each>

          <Flex gap='8px'>
            <Condition if='{{ stateOf("dynamic_form").length < 5 }}'>
              <State.Insertion id='dynamic_form/add_item' target='dynamic_form'>
                <Param
                  path='{{ concat("[", stateOf("dynamic_form").length, "]", ".id") }}'
                  value='{{ concat("new_field", random()) }}'
                />
                <Param
                  path='{{ concat("[", stateOf("dynamic_form").length, "]", ".value") }}'
                  value='New field'
                />
              </State.Insertion>
              <Button command='run' commandFor='dynamic_form/add_item'>
                Add field
              </Button>
            </Condition>

            <Button disabled>Submit</Button>
          </Flex>
        </Widget>

        <Widget>
          <Heading level='2'>Infinite queries</Heading>
          <Paragraph>Example of pagintated query</Paragraph>

          <Heading level='3'>Posts</Heading>

          <InfiniteQuery id='feed' resource='/api/posts?limit=10&delay=500'>
            <RequestParam in='query' path='skip' value='{{ dataOf("feed").pages.length * 10 }}' />
          </InfiniteQuery>

          <Condition if='{{ statusOf("feed") == "pending" && !dataOf("feed").pages.length }}'>
            <Text value='Loading first page...' />
          </Condition>

          <Condition if='{{ statusOf("feed") == "failure" && !dataOf("feed").pages.length }}'>
            <Text value='Failed to fetch posts' />
          </Condition>

          <Condition if='{{ lastOf(dataOf("feed").pages) }}'>
            <Each of='{{ lastOf(dataOf("feed").pages).posts }}' as='$post'>
              <Paragraph>
                <Display of='{{ $post.title }}' />
              </Paragraph>
            </Each>

            <Button
              command='goNextPage'
              commandFor='feed'
              disabled='{{ statusOf("feed") == "pending" }}'
            >
              Next page
            </Button>
          </Condition>
        </Widget>
      </Layout.Main>

      <Layout.Aside>
        <Widget>
          <Heading level='3'>Example page</Heading>
          <Paragraph>
            <Text value='This page is demo of using BDUI via ' />
            <Text bold value='@krutoo/bdui' />
          </Paragraph>
          <Paragraph>
            <Text value='See network activity in devtools - all UI is controlled by server' />
          </Paragraph>
        </Widget>
      </Layout.Aside>

      <Modal id='status_modal'>
        <Heading level='2'>Status update</Heading>
        <Paragraph>Success submit triggers update of status widget info</Paragraph>

        <Form
          id='status_form'
          resource='/api/status?delay=500'
          method='PUT'
          onSubmitDone='handle_submit_done'
        >
          <Condition if='{{ isFailed("status_form") }}'>
            <Text color='#f00' value='Form submit failed' />
          </Condition>

          <Select id='field_status' name='status' disabled='{{ isPending("status_form") }}'>
            <Option value='foo'>Foo</Option>
            <Option value='bar'>Bar</Option>
            <Option value='baz'>Baz</Option>
          </Select>

          <Condition if='{{ valueOf("field_status") === "bar" || valueOf("field_status") === "baz" }}'>
            <Flex direction='column' gap='6px'>
              <Input
                id='field_reason'
                placeholder='Reason...'
                name='reason'
                disabled='{{ isPending("status_form") }}'
                minLength='3'
                maxLength='100'
              />

              <Condition if='{{ isInvalid("field_reason") }}'>
                <Text color='#f00' value='Invalid reason text' />
              </Condition>
            </Flex>
          </Condition>
        </Form>

        <Flex grow gap='8px'>
          <Button
            command='submit'
            commandFor='status_form'
            disabled='{{ isPending("status_form") }}'
          >
            Submit
          </Button>
          <Button
            command='close'
            commandFor='status_modal'
            disabled='{{ isPending("status_form") }}'
          >
            Cancel
          </Button>
        </Flex>

        <Command.Sequence id='handle_submit_done'>
          <Command type='flush' for='status_info' />
          <Command type='close' for='status_modal' />
        </Command.Sequence>
      </Modal>
    </Layout>
  );
}
